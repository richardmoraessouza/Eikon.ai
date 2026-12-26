// Supported image destinations in Supabase Storage, including group avatars.
export type MidiaTipo = 'usuario' | 'personagem' | 'grupo';

export const uploadMidia = async (
  file: File,
  tipo: MidiaTipo = 'usuario',
  previousPath?: string | null,
) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('tipo', tipo);
  if (previousPath) {
    formData.append('previousPath', previousPath);
  }

  return sendUploadRequest(formData);
};

export const copyMidiaToGroup = async (sourceUrl: string) => {
  const formData = new FormData();
  formData.append('sourceUrl', sourceUrl);
  formData.append('tipo', 'grupo');

  return sendUploadRequest(formData);
};

const sendUploadRequest = async (formData: FormData) => {
  const response = await fetch('/api/supabase/upload', {
    method: 'POST',
    body: formData,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload?.detail || payload?.error || 'Could not upload media to Supabase.');
  }

  return {
    path: payload.path,
    publicUrl: payload.publicUrl,
  };
};
