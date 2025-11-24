/**
 * Processa e converte documentos para Base64
 * Para documentos, não fazemos compressão como imagens, mas validamos o tamanho
 */

export interface ProcessedDocument {
  name: string;
  type: string;
  size: number;
  base64: string;
}

/**
 * Valida se o arquivo é um documento aceito
 */
export function validateDocumentFile(file: File): boolean {
  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'image/jpeg',
    'image/png',
  ];

  const maxSize = 10 * 1024 * 1024; // 10MB

  if (!allowedTypes.includes(file.type)) {
    console.error('❌ Tipo de arquivo não suportado:', file.type);
    return false;
  }

  if (file.size > maxSize) {
    console.error('❌ Arquivo muito grande:', `${(file.size / 1024 / 1024).toFixed(2)}MB`);
    return false;
  }

  return true;
}

/**
 * Converte arquivo para Base64
 */
export function convertFileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const result = reader.result as string;
      if (result && result.startsWith('data:')) {
        resolve(result);
      } else {
        reject(new Error('Falha ao converter arquivo para Base64'));
      }
    };

    reader.onerror = () => {
      reject(new Error('Erro ao ler arquivo'));
    };

    reader.readAsDataURL(file);
  });
}

/**
 * Processa documento: valida, converte para Base64 e retorna dados processados
 */
export async function processDocument(file: File): Promise<ProcessedDocument> {
  // Validar arquivo
  if (!validateDocumentFile(file)) {
    throw new Error('Arquivo inválido');
  }

  try {
    // Converter para Base64
    const base64 = await convertFileToBase64(file);

    return {
      name: file.name,
      type: file.type,
      size: file.size,
      base64,
    };
  } catch (error) {
    console.error('❌ Erro ao processar documento:', error);
    throw error;
  }
}

/**
 * Processa múltiplos documentos
 */
export async function processDocuments(files: File[]): Promise<ProcessedDocument[]> {
  const processedDocuments: ProcessedDocument[] = [];

  for (const file of files) {
    try {
      const processed = await processDocument(file);
      processedDocuments.push(processed);
    } catch (error) {
      console.error(`❌ Erro ao processar ${file.name}:`, error);
      throw error;
    }
  }

  return processedDocuments;
}
