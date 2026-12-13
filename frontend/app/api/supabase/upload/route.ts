// eikon/frontend/app/api/supabase/upload/route.ts
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabaseAdmin = supabaseUrl && supabaseSecretKey
  ? createClient(supabaseUrl, supabaseSecretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const sourceUrl = String(formData.get('sourceUrl') || '').trim();
    const tipo = String(formData.get('tipo') || 'usuario');
    const previousPath = String(formData.get('previousPath') || '').trim();

    if (!file && !sourceUrl) {
      return NextResponse.json({ error: 'Arquivo ausente' }, { status: 400 });
    }

    const bucketName = process.env.SUPABASE_BUCKET || 'photos from eikon.ia';
    const folderByType: Record<string, string> = {
      usuario: 'usuarios',
      personagem: 'Characters',
      grupo: 'groups',
    };
    const folder = folderByType[tipo];
    if (!folder) {
      return NextResponse.json({ error: 'Tipo de mídia inválido' }, { status: 400 });
    }

    if (!supabaseUrl || !supabaseSecretKey || !supabaseAdmin) {
      return NextResponse.json(
        {
          error: 'Configuração do Supabase incompleta. Configure SUPABASE_URL e SUPABASE_SECRET_KEY no ambiente do servidor.',
        },
        { status: 500 }
      );
    }

    let fileData: Blob | null = file;
    let originalName = file?.name || '';
    if (!file && sourceUrl) {
      if (tipo !== 'grupo') {
        return NextResponse.json({ error: 'A cópia de imagens só é permitida para grupos.' }, { status: 400 });
      }

      let sourcePath = '';
      try {
        const parsedSourceUrl = new URL(sourceUrl);
        const supabaseOrigin = new URL(supabaseUrl).origin;
        const decodedPath = decodeURIComponent(parsedSourceUrl.pathname);
        const bucketPrefix = `/storage/v1/object/public/${bucketName}/`;

        if (parsedSourceUrl.origin !== supabaseOrigin || !decodedPath.startsWith(bucketPrefix)) {
          return NextResponse.json({ error: 'A imagem de origem não pertence ao bucket configurado.' }, { status: 400 });
        }

        sourcePath = decodedPath.slice(bucketPrefix.length);
      } catch {
        return NextResponse.json({ error: 'URL da imagem de origem inválida.' }, { status: 400 });
      }

      const sourceFolder = sourcePath.split('/')[0];
      if (
        !['Characters', 'personagens'].includes(sourceFolder) ||
        sourcePath.split('/').some((segment) => !segment || segment === '.' || segment === '..') ||
        sourcePath.includes('\\')
      ) {
        return NextResponse.json({ error: 'A imagem de origem não está em uma pasta de personagens permitida.' }, { status: 400 });
      }

      const { data: sourceFile, error: downloadError } = await supabaseAdmin.storage
        .from(bucketName)
        .download(sourcePath);
      if (downloadError || !sourceFile) {
        return NextResponse.json(
          { error: 'Falha ao carregar a imagem do personagem', detail: downloadError?.message },
          { status: 500 }
        );
      }
      fileData = sourceFile;
      originalName = sourcePath.split('/').pop() || 'personagem';
    }

    if (!fileData) {
      return NextResponse.json({ error: 'Arquivo ausente' }, { status: 400 });
    }

    const extension = (originalName.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]+/g, '');
    const baseName = (originalName.replace(/\.[^.]+$/, '') || 'arquivo')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9._-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 80) || 'arquivo';
    const safeName = `${baseName}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const filePath = `${folder}/${safeName}.${extension || 'bin'}`;

    const bytes = await fileData.arrayBuffer();
    const buffer = Buffer.from(bytes);

    let removedPrevious = false;
    if (previousPath) {
      try {
        const { error: removeError } = await supabaseAdmin.storage.from(bucketName).remove([previousPath]);
        removedPrevious = !removeError;
        if (removeError) {
          console.warn('[Supabase upload] Falha ao remover imagem antiga:', removeError.message);
        }
      } catch (cleanupError) {
        console.warn('[Supabase upload] Falha ao remover imagem antiga:', cleanupError);
      }
    }
    const { error: uploadError } = await supabaseAdmin.storage
      .from(bucketName)
      .upload(filePath, buffer, {
        contentType: fileData.type || 'application/octet-stream',
        upsert: true,
      });

    if (uploadError) {
      return NextResponse.json({ error: 'Falha no upload do Supabase', detail: uploadError.message }, { status: 500 });
    }


    const { data: publicUrlData } = supabaseAdmin.storage.from(bucketName).getPublicUrl(filePath);

    return NextResponse.json({
      path: filePath,
      publicUrl: publicUrlData.publicUrl,
      removedPrevious,
      previousPath,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro inesperado';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}