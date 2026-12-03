import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import type {
  AttachmentDto,
  FeedbackTone,
  RecordDto,
  RecordListItemDto,
  RecordPageDto,
  RecordPriority,
  RecordStatus,
  RecordType,
  TaskRepeat,
} from "@manutencao/shared";
import { api } from "../../../app/http";

const PAGE_SIZE = 50;

// Listas de registros crescem sem limite: vêm 50 por vez, com os filtros aplicados no servidor.
export function useRecordPages(scope: string, params: URLSearchParams, options: { enabled?: boolean; path?: string } = {}) {
  const path = options.path ?? "/api/records";
  const search = params.toString();
  return useInfiniteQuery({
    queryKey: ["records", "list", scope, path, search],
    queryFn: ({ pageParam }) => {
      const query = new URLSearchParams(params);
      query.set("limit", String(PAGE_SIZE));
      if (pageParam) query.set("cursor", pageParam);
      return api<RecordPageDto>(`${path}?${query}`);
    },
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    // Trocar o filtro mantém a lista anterior na tela até a nova chegar.
    placeholderData: keepPreviousData,
    enabled: options.enabled ?? true,
  });
}

export function flattenPages(pages: RecordPageDto[] | undefined): RecordListItemDto[] {
  return pages?.flatMap((page) => page.items) ?? [];
}

const fetchRecord = (id: string) => api<RecordDto>(`/api/records/${id}`);

export function useRecord(id: string) {
  return useQuery({
    queryKey: ["records", id],
    queryFn: () => fetchRecord(id),
  });
}

// Depois de gravar uma ficha o cache dela já está certo (vem da resposta): refaz as listas, não a ficha.
export function invalidateRecords(client: QueryClient, savedId?: string) {
  void client.invalidateQueries({
    queryKey: ["records"],
    predicate: (query) => query.queryKey[1] !== savedId,
  });
  void client.invalidateQueries({ queryKey: ["dashboard"] });
  // Chamado é registro: excluir ou mexer numa pendência dele muda a tela de Chamados.
  void client.invalidateQueries({ queryKey: ["chamados"] });
  // Tarefa que vira prioridade alta ganha o lembrete "1 h antes" na API.
  void client.invalidateQueries({ queryKey: ["reminders"] });
}

export function useCaptureRecord() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { type: RecordType; body: string; occurredAt: string; memberId: string | null; tone?: FeedbackTone | null }) =>
      api<RecordDto>("/api/records", { method: "POST", body: JSON.stringify(input) }),
    onSuccess: () => invalidateRecords(client),
  });
}

export type TaskSheetBody = {
  body: string;
  occurredAt: string;
  status: RecordStatus;
  memberId: string | null;
  factoryId: string | null;
  tag: string | null;
  line: string | null;
  priority: RecordPriority | null;
  dueAt: string | null;
  dueHasTime: boolean;
  notes: string | null;
  // Sem o campo, a API mantém a regra gravada; null tira a repetição.
  repeat?: TaskRepeat | null;
};

export type FeedbackSheetBody = {
  body: string;
  occurredAt: string;
  memberId: string | null;
  tone: FeedbackTone | null;
  notes: string | null;
};

export type ProblemSheetBody = {
  body: string;
  occurredAt: string;
  memberId: string | null;
  lineId: string | null;
  lineLabel: string | null;
  machineId: string | null;
  subassemblyId: string | null;
  notes: string | null;
};

// Com `type` diferente do atual, a ficha troca o tipo do registro.
export type SheetBody = (TaskSheetBody | FeedbackSheetBody | ProblemSheetBody) & { type?: RecordType };

export function useUpdateRecord(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: SheetBody) =>
      api<RecordDto>(`/api/records/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: (record) => {
      client.setQueryData(["records", id], record);
      invalidateRecords(client, id);
    },
  });
}

export function useAddAttachment(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => {
      const body = new FormData();
      body.append("file", file);
      return api<AttachmentDto>(`/api/records/${id}/attachments`, { method: "POST", body });
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["records", id] });
    },
  });
}

export function useRemoveAttachment(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (attachmentId: string) => api(`/api/records/${id}/attachments/${attachmentId}`, { method: "DELETE" }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["records", id] });
    },
  });
}

/**
 * Limpa o cache depois de excluir um registro. Excluir pode levar junto o RP de quem o registro é espelho:
 * refaz também RPs e pós-preventivas.
 * @example await deleteRecord(id); forgetDeletedRecord(client, id);
 */
export function forgetDeletedRecord(client: QueryClient, id: string): void {
  client.removeQueries({ queryKey: ["records", id], exact: true });
  invalidateRecords(client, id);
  void client.invalidateQueries({ queryKey: ["rp"] });
  void client.invalidateQueries({ queryKey: ["post-preventives"] });
}

export function useDeleteRecord() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api(`/api/records/${id}`, { method: "DELETE" }),
    onSuccess: (_result, id) => forgetDeletedRecord(client, id),
  });
}
