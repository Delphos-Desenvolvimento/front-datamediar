import imageCompression from 'browser-image-compression';

export async function compressAndConvertToBase64(
  file: File,
  maxWidth = 400,
  maxHeight = 400,
  quality = 0.7,
): Promise<string> {
  // Verificar se imageCompression está disponível
  if (typeof imageCompression !== 'function') {
    throw new Error('imageCompression não está disponível');
  }

  const options = {
    maxSizeMB: 1,
    maxWidthOrHeight: Math.max(maxWidth, maxHeight),
    useWebWorker: true,
    initialQuality: quality,
  };

  try {
    const compressedFile = await imageCompression(file, options);
    const base64 = await imageCompression.getDataUrlFromFile(compressedFile);

    // Verificar se o base64 é válido
    if (!base64 || typeof base64 !== 'string' || !base64.startsWith('data:')) {
      throw new Error('Base64 gerado é inválido');
    }

    return base64;
  } catch (error) {
    console.error('❌ UTILS: Erro na compressão:', error);
    console.error('🔍 UTILS: Detalhes do erro:', {
      message: error.message,
      stack: error.stack,
      name: error.name,
    });
    throw error;
  }
}

/**
 * Converte todas as imagens em um HTML para base64
 * @param htmlContent - Conteúdo HTML que pode conter imagens
 * @returns Promise<string> - HTML com imagens convertidas para base64
 */
export async function convertImagesToBase64(htmlContent: string): Promise<string> {
  if (!htmlContent) return htmlContent;

  try {
    // Criar um DOM parser temporário
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlContent, 'text/html');
    const images = doc.querySelectorAll('img');

    // Processar cada imagem
    const imagePromises = Array.from(images).map(async img => {
      const src = img.getAttribute('src');

      // Se já é base64, pular
      if (src && src.startsWith('data:')) {
        return;
      }

      // Se é uma URL externa, tentar converter
      if (src && (src.startsWith('http') || src.startsWith('//'))) {
        try {
          const response = await fetch(src);
          const blob = await response.blob();

          // Comprimir e converter para base64
          const base64 = await compressAndConvertToBase64(blob as File, 800, 600, 0.8);
          img.setAttribute('src', base64);

          console.log('✅ Imagem convertida para base64:', src);
        } catch (error) {
          console.warn('⚠️ Não foi possível converter imagem:', src, error);
        }
      }
    });

    // Aguardar todas as conversões
    await Promise.all(imagePromises);

    // Retornar o HTML atualizado
    return doc.documentElement.innerHTML;
  } catch (error) {
    console.error('❌ Erro ao converter imagens para base64:', error);
    return htmlContent; // Retornar original em caso de erro
  }
}

/**
 * Converte uma imagem de URL para base64
 * @param imageUrl - URL da imagem
 * @returns Promise<string> - Base64 da imagem
 */
export async function convertImageUrlToBase64(imageUrl: string): Promise<string> {
  try {
    const response = await fetch(imageUrl);
    const blob = await response.blob();
    return await compressAndConvertToBase64(blob as File, 800, 600, 0.8);
  } catch (error) {
    console.error('❌ Erro ao converter URL para base64:', error);
    throw error;
  }
}
