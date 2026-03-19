import { useQueryClient } from "@tanstack/react-query";
import {
  useLogin as useGenLogin,
  useLogout as useGenLogout,
  useCreateUser as useGenCreateUser,
  useUpdateUser as useGenUpdateUser,
  useCreateProject as useGenCreateProject,
  useUpdateProject as useGenUpdateProject,
  useSubmitProject as useGenSubmitProject,
  useTransitionProject as useGenTransitionProject,
  useCreateReferential as useGenCreateReferential,
  useCreateCriterion as useGenCreateCriterion,
  useUpdateCriterion as useGenUpdateCriterion,
  useSaveEvaluation as useGenSaveEvaluation,
  useUploadDocument as useGenUploadDocument,
  useAddComment as useGenAddComment,
  useMarkNotificationRead as useGenMarkNotificationRead,
  useMarkAllNotificationsRead as useGenMarkAllNotificationsRead,
  getGetMeQueryKey,
  getListUsersQueryKey,
  getListProjectsQueryKey,
  getGetProjectQueryKey,
  getListReferentialsQueryKey,
  getGetReferentialQueryKey,
  getGetProjectEvaluationsQueryKey,
  getGetProjectScoringQueryKey,
  getListProjectDocumentsQueryKey,
  getListProjectCommentsQueryKey,
  getListNotificationsQueryKey,
  getGetDashboardStatsQueryKey,
  getGetPipelineStatsQueryKey
} from "@workspace/api-client-react";

// Wrap mutations to automatically invalidate the relevant queries

export function useLoginMutation() {
  const qc = useQueryClient();
  return useGenLogin({
    mutation: {
      onSuccess: () => qc.invalidateQueries({ queryKey: getGetMeQueryKey() })
    }
  });
}

export function useLogoutMutation() {
  const qc = useQueryClient();
  return useGenLogout({
    mutation: {
      onSuccess: () => {
        qc.clear();
        window.location.href = "/login";
      }
    }
  });
}

export function useCreateUserMutation() {
  const qc = useQueryClient();
  return useGenCreateUser({
    mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getListUsersQueryKey() }) }
  });
}

export function useCreateProjectMutation() {
  const qc = useQueryClient();
  return useGenCreateProject({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListProjectsQueryKey() });
        qc.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
        qc.invalidateQueries({ queryKey: getGetPipelineStatsQueryKey() });
      }
    }
  });
}

export function useUpdateProjectMutation(id: number) {
  const qc = useQueryClient();
  return useGenUpdateProject({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetProjectQueryKey(id) });
        qc.invalidateQueries({ queryKey: getListProjectsQueryKey() });
      }
    }
  });
}

export function useTransitionProjectMutation(id: number) {
  const qc = useQueryClient();
  return useGenTransitionProject({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetProjectQueryKey(id) });
        qc.invalidateQueries({ queryKey: getListProjectsQueryKey() });
        qc.invalidateQueries({ queryKey: getListProjectCommentsQueryKey(id) });
        qc.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
      }
    }
  });
}

export function useCreateReferentialMutation() {
  const qc = useQueryClient();
  return useGenCreateReferential({
    mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getListReferentialsQueryKey() }) }
  });
}

export function useCreateCriterionMutation(refId: number) {
  const qc = useQueryClient();
  return useGenCreateCriterion({
    mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getGetReferentialQueryKey(refId) }) }
  });
}

export function useSaveEvaluationMutation(projectId: number) {
  const qc = useQueryClient();
  return useGenSaveEvaluation({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetProjectEvaluationsQueryKey(projectId) });
        qc.invalidateQueries({ queryKey: getGetProjectScoringQueryKey(projectId) });
        qc.invalidateQueries({ queryKey: getGetProjectQueryKey(projectId) });
      }
    }
  });
}

export function useUploadDocumentMutation(projectId: number) {
  const qc = useQueryClient();
  return useGenUploadDocument({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListProjectDocumentsQueryKey(projectId) });
        qc.invalidateQueries({ queryKey: getGetProjectQueryKey(projectId) });
      }
    }
  });
}

export function useAddCommentMutation(projectId: number) {
  const qc = useQueryClient();
  return useGenAddComment({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListProjectCommentsQueryKey(projectId) });
        qc.invalidateQueries({ queryKey: getGetProjectQueryKey(projectId) });
      }
    }
  });
}

export function useMarkNotificationReadMutation() {
  const qc = useQueryClient();
  return useGenMarkNotificationRead({
    mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getListNotificationsQueryKey() }) }
  });
}
