import { useMutation, useQuery, useQueryClient } from 'react-query';
import { AuthApi } from 'app/configs/data/client/RepositoryAuthClient';

export const KYC_STATUS_KEY = ['kyc-status'];

// ─── raw API calls ────────────────────────────────────────────────────────────
const api = {
  getStatus:           ()  => AuthApi().get('/auth-user/kyc/status'),
  submitFace:          (b) => AuthApi().post('/auth-user/kyc/face', b),
  submitDocument:      (b) => AuthApi().post('/auth-user/kyc/document', b),
  verifyFace:          (b) => AuthApi().post('/auth-user/kyc/face/verify', b),
  webauthnRegOptions:  ()  => AuthApi().get('/auth-user/kyc/webauthn/register/options'),
  webauthnRegVerify:   (b) => AuthApi().post('/auth-user/kyc/webauthn/register/verify', b),
  webauthnAuthOptions: (b) => AuthApi().post('/auth-user/kyc/webauthn/auth/options', b),
  webauthnAuthVerify:  (b) => AuthApi().post('/auth-user/kyc/webauthn/auth/verify', b),
};

// ─── hooks ────────────────────────────────────────────────────────────────────

export function useGetKycStatus() {
  return useQuery(KYC_STATUS_KEY, api.getStatus, {
    // A guest has no session: the 401 would reset it and reload the page (found by the 23 Nov 2026 guest-page sweep on /account/kyc).
    enabled: Boolean(localStorage.getItem('jwt_access_token')),
    staleTime: 5 * 60 * 1000,
    cacheTime: 30 * 60 * 1000,
    // Don't hammer the backend on server errors — one retry is enough
    retry: (failureCount, error) => {
      if (error?.response?.status >= 500) return false;
      return failureCount < 1;
    },
    select: (res) => res.data,
  });
}

function useKycMutation(fn) {
  const qc = useQueryClient();
  return useMutation(fn, {
    onSuccess: () => qc.invalidateQueries(KYC_STATUS_KEY),
  });
}

export const useSubmitFace            = () => useKycMutation(api.submitFace);
export const useSubmitDocument        = () => useKycMutation(api.submitDocument);
export const useVerifyWebAuthnReg     = () => useKycMutation(api.webauthnRegVerify);

export const useVerifyFace            = () => useMutation(api.verifyFace);
export const useGetWebAuthnRegOptions = () => useMutation(api.webauthnRegOptions);
export const useGetWebAuthnAuthOptions= () => useMutation(api.webauthnAuthOptions);
export const useVerifyWebAuthnAuth    = () => useMutation(api.webauthnAuthVerify);

// ─── Private document upload (reg-062) ───────────────────────────────────────
// Documents go through the gateway into private storage. Never upload one from the browser to a third party.
function readAsDataUri(file) {
  return new Promise((resolve, reject) => {
    const reader = new window.FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read the file. Please try another one.'));
    reader.readAsDataURL(file);
  });
}

async function uploadPrivate(route, file) {
  const base64 = await readAsDataUri(file);
  const res = await AuthApi().post(route, { base64 });
  const data = res?.data;
  if (!data?.url) throw new Error('Document upload failed. Please try again.');
  return { url: data.url, publicId: data.publicId };
}

/** Identity check (biometric KYC). */
export const uploadIdentityDocumentImage = (file) => uploadPrivate('/auth-user/kyc/document/upload-attachment', file);

/** Wallet verification (fintech), kept separate from identity KYC. Returns the link to submit. */
export const uploadDocumentImage = async (file) =>
  (await uploadPrivate('/fintech-accounts/user/account/kyc/upload-attachment', file)).url;
