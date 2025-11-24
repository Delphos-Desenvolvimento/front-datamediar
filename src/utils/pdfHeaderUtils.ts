export interface PDFHeaderConfig {
  logoUrl?: string;
  logo_url?: string; // Adicionar suporte para snake_case também
  chamberName?: string;
  chamber_name?: string; // Adicionar suporte para snake_case também
  address?: string;
  cnpj?: string;
  phone?: string;
  customStyles?: string;
}

export const DEFAULT_HEADER_CONFIG: PDFHeaderConfig = {
  chamberName: 'CÂMARA DE MEDIAÇÃO E ARBITRAGEM - DATA MEDIAR',
  address: 'R. JOÃO EMILIO FALCÃO, 603 - FÁTIMA, TERESINA - PI',
  cnpj: 'CNPJ: 61.180.904/0001-30',
  phone: '(86) 8159-4807',
  customStyles: `
    .header-container {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin: 0 0 30px 0;
      padding: 20px 0;
      border-bottom: 2px solid #e5e7eb;
      position: relative;
      top: 0;
      left: 0;
      right: 0;
      background: white;
      width: 100%;
      min-height: 100px;
      box-sizing: border-box;
      z-index: 1000;
      visibility: visible;
      opacity: 1;
    }
    .logo-section {
      flex: 0 0 200px;
      display: flex;
      align-items: center;
      gap: 15px;
      visibility: visible;
      opacity: 1;
    }
    .logo-image {
      width: 80px;
      height: auto;
      display: block;
      max-width: 100%;
      flex-shrink: 0;
      visibility: visible;
      opacity: 1;
    }
    .logo-placeholder {
      width: 80px;
      height: 60px;
      background: #f3f4f6;
      border: 1px solid #d1d5db;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      visibility: visible;
      opacity: 1;
    }
    .logo-text {
      font-size: 16px;
      font-weight: bold;
      color: #374151;
      margin: 0;
      line-height: 1.2;
      visibility: visible;
      opacity: 1;
    }
    .logo-subtext {
      font-size: 12px;
      color: #6b7280;
      margin: 0;
      line-height: 1.2;
      visibility: visible;
      opacity: 1;
    }
    .info-section {
      flex: 1;
      margin-left: 15px;
      text-align: right;
      visibility: visible;
      opacity: 1;
    }
    .chamber-name {
      font-size: 16px;
      font-weight: bold;
      color: #111827;
      margin: 0 0 10px 0;
      text-transform: uppercase;
      visibility: visible;
      opacity: 1;
    }
    .header-divider {
      border-top: 1px solid #d1d5db;
      margin: 10px 0;
    }
    .contact-info {
      font-size: 12px;
      color: #374151;
      margin: 5px 0;
      line-height: 1.4;
      visibility: visible;
      opacity: 1;
    }
  `,
};

export function generatePDFHeader(config: PDFHeaderConfig = {}): string {
  console.log('🔍 generatePDFHeader - Input config:', config);
  console.log('🔍 generatePDFHeader - Config type:', typeof config);
  console.log('🔍 generatePDFHeader - Config keys:', Object.keys(config));
  console.log('🔍 generatePDFHeader - logo_url value:', config.logo_url);
  console.log('🔍 generatePDFHeader - logo_url type:', typeof config.logo_url);
  console.log('🔍 generatePDFHeader - logo_url length:', config.logo_url?.length || 0);

  // Mapear campos do backend (snake_case) para a interface (camelCase)
  const mappedConfig: PDFHeaderConfig = {
    logoUrl: config.logo_url ?? config.logoUrl,
    chamberName: config.chamber_name ?? config.chamberName,
    address: config.address,
    cnpj: config.cnpj,
    phone: config.phone,
    customStyles: config.customStyles,
  };

  console.log('🔍 generatePDFHeader - Mapped config:', mappedConfig);
  console.log('🔍 generatePDFHeader - Final logoUrl:', mappedConfig.logoUrl);
  console.log('🔍 generatePDFHeader - Final logoUrl type:', typeof mappedConfig.logoUrl);
  console.log('🔍 generatePDFHeader - Final logoUrl length:', mappedConfig.logoUrl?.length || 0);
  console.log('🔍 generatePDFHeader - Final chamberName:', mappedConfig.chamberName);
  console.log('🔍 generatePDFHeader - Final address:', mappedConfig.address);
  console.log('🔍 generatePDFHeader - Final cnpj:', mappedConfig.cnpj);
  console.log('🔍 generatePDFHeader - Final phone:', mappedConfig.phone);

  const finalConfig = { ...DEFAULT_HEADER_CONFIG, ...mappedConfig };

  console.log('🔍 generatePDFHeader - Final config after merge:', finalConfig);
  console.log('🔍 generatePDFHeader - DEFAULT_HEADER_CONFIG:', DEFAULT_HEADER_CONFIG);
  console.log('🔍 generatePDFHeader - mappedConfig:', mappedConfig);

  // Usar logo real se disponível, senão usar texto estilizado
  const logoHtml = finalConfig.logoUrl
    ? (() => {
        const imageUrl = finalConfig.logoUrl.startsWith('data:')
          ? finalConfig.logoUrl // Base64 (compatibilidade)
          : (() => {
              let baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';

              // Corrigir duplicação de /api se existir
              if (baseUrl.endsWith('/api')) {
                baseUrl = baseUrl.replace('/api', '');
              }

              return `${baseUrl}/api/email/test-image/${finalConfig.logoUrl.split('/').pop()}`;
            })(); // Endpoint de proxy

        console.log('🔍 generatePDFHeader - Logo URL construída:', imageUrl);
        console.log('🔍 generatePDFHeader - VITE_API_URL:', import.meta.env.VITE_API_URL);
        console.log('🔍 generatePDFHeader - finalConfig.logoUrl:', finalConfig.logoUrl);

        return `<img src="${imageUrl}" alt="DATA Mediar" style="width: 80px; height: auto; display: block; max-width: 100%;" />`;
      })()
    : `<div style="width: 80px; height: 60px; background: linear-gradient(135deg, #007bff, #0056b3); border-radius: 8px; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 14px; text-align: center; line-height: 1.2;">
        DATA<br>MEDIAR
      </div>`;

  console.log('🔍 generatePDFHeader - Logo HTML:', logoHtml);
  console.log('🔍 generatePDFHeader - Has logo URL:', !!finalConfig.logoUrl);
  console.log('🔍 generatePDFHeader - Logo URL value:', finalConfig.logoUrl);

  const headerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin: 0; padding: 0; background: white; width: 100%; height: 60px;">
      <div style="flex: 0 0 200px; display: flex; align-items: center; gap: 15px;">
        ${logoHtml}
        <div>
          <p style="font-size: 16px; font-weight: bold; color: #374151; margin: 0; padding: 0; line-height: 1.2;">DATA MEDIAR</p>
        </div>
      </div>
      
      <div style="flex: 1; margin-left: 15px; text-align: right;">
        <h1 style="font-size: 16px; font-weight: bold; color: #111827; margin: 0; padding: 0; text-transform: uppercase;">${finalConfig.chamberName || 'CÂMARA DE MEDIAÇÃO E ARBITRAGEM - DATA MEDIAR'}</h1>
        <p style="font-size: 12px; color: #374151; margin: 0; padding: 0; line-height: 1.4;">${finalConfig.cnpj ? finalConfig.cnpj.replace('CNPJ: ', '') : 'CNPJ: 61.180.904/0001-30'}</p>
        ${finalConfig.phone ? `<p style=\"font-size: 12px; color: #374151; margin: 0; padding: 0; line-height: 1.4;\">${finalConfig.phone}</p>` : ''}
      </div>
    </div>
  `;

  console.log('🔍 generatePDFHeader - Header HTML length:', headerHTML.length);
  console.log(
    '🔍 generatePDFHeader - Header contains logo-image:',
    headerHTML.includes('logo-image'),
  );
  console.log(
    '🔍 generatePDFHeader - Header contains DATA Mediar:',
    headerHTML.includes('DATA Mediar'),
  );
  console.log(
    '🔍 generatePDFHeader - Header contains chamberName:',
    headerHTML.includes(finalConfig.chamberName),
  );
  console.log(
    '🔍 generatePDFHeader - Header contains address:',
    headerHTML.includes(finalConfig.address),
  );

  return headerHTML;
}

export function generateFullPDFTemplate(
  headerConfig: PDFHeaderConfig = {},
  content: string,
  title?: string,
  additionalStyles?: string,
): string {
  console.log('🔍 generateFullPDFTemplate - headerConfig:', headerConfig);
  console.log('🔍 generateFullPDFTemplate - content length:', content.length);
  console.log('🔍 generateFullPDFTemplate - title:', title);

  const header = generatePDFHeader(headerConfig);

  console.log('🔍 generateFullPDFTemplate - Generated header length:', header.length);
  console.log(
    '🔍 generateFullPDFTemplate - Header contains header-container:',
    header.includes('header-container'),
  );

  const fullTemplate = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title || 'Documento'}</title>
      <style>
        * {
          box-sizing: border-box;
        }
        body {
          font-family: 'Arial', sans-serif;
          line-height: 1.6;
          color: #333;
          margin: 0;
          padding: 0;
          font-size: 12px;
          background: white;
          min-height: 100vh;
        }
        .document-title {
          text-align: center;
          font-size: 18px;
          font-weight: bold;
          margin: 20px 0;
          text-transform: uppercase;
        }
        .content-section {
          margin-top: 15px;
          padding: 0 20px;
        }
        .field-label {
          font-weight: bold;
          margin-bottom: 5px;
        }
        .field-value {
          margin-bottom: 15px;
          padding-left: 10px;
        }
        .signature-section {
          margin-top: 50px;
          text-align: center;
        }
        .signature-line {
          border-top: 1px solid #000;
          width: 200px;
          margin: 10px auto;
        }
        ${additionalStyles || ''}
      </style>
    </head>
    <body>
      ${header}
      
      ${title ? `<h1 class="document-title">${title}</h1>` : ''}
      
      <div class="content-section">
        ${content}
      </div>
    </body>
    </html>
  `;

  console.log('🔍 generateFullPDFTemplate - Full template length:', fullTemplate.length);
  console.log(
    '🔍 generateFullPDFTemplate - Full template contains header-container:',
    fullTemplate.includes('header-container'),
  );

  return fullTemplate;
}

// Função para gerar cabeçalhos específicos por tipo de documento
export function generateContractHeader(): string {
  return generatePDFHeader({
    customStyles:
      DEFAULT_HEADER_CONFIG.customStyles +
      `
      .contract-header {
        background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
        padding: 15px;
        border-radius: 8px;
        margin-bottom: 20px;
      }
    `,
  });
}

export function generateTermHeader(): string {
  return generatePDFHeader({
    customStyles:
      DEFAULT_HEADER_CONFIG.customStyles +
      `
      .term-header {
        background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
        padding: 15px;
        border-radius: 8px;
        margin-bottom: 20px;
      }
    `,
  });
}

export function generateAgreementHeader(): string {
  return generatePDFHeader({
    customStyles:
      DEFAULT_HEADER_CONFIG.customStyles +
      `
      .agreement-header {
        background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);
        padding: 15px;
        border-radius: 8px;
        margin-bottom: 20px;
      }
    `,
  });
}

export function generateEmailHeader(config: PDFHeaderConfig = {}): string {
  // Mapear campos do backend (snake_case) para a interface (camelCase)
  const mappedConfig: PDFHeaderConfig = {
    logoUrl: config.logo_url || config.logoUrl,
    chamberName: config.chamber_name || config.chamberName,
    address: config.address,
    cnpj: config.cnpj,
    phone: config.phone,
    customStyles: config.customStyles,
  };

  const finalConfig = { ...DEFAULT_HEADER_CONFIG, ...mappedConfig };

  // Usar logo real se disponível, senão usar texto estilizado
  const logoHtml = finalConfig.logoUrl
    ? `<img src="${finalConfig.logoUrl}" alt="DATA Mediar" style="width: 80px; height: auto; display: block; max-width: 100%;" />`
    : `<div style="width: 80px; height: 60px; background: linear-gradient(135deg, #007bff, #0056b3); border-radius: 8px; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 14px; text-align: center; line-height: 1.2;">
        DATA<br>MEDIAR
      </div>`;

  const headerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin: 0 0 30px 0; padding: 20px 0; border-bottom: 2px solid #e5e7eb; background: white; width: 100%; min-height: 100px;">
      <div style="flex: 0 0 200px; display: flex; align-items: center; gap: 15px;">
        ${logoHtml}
        <div>
          <p style="font-size: 16px; font-weight: bold; color: #374151; margin: 0; line-height: 1.2;">DATA MEDIAR</p>
        </div>
      </div>
      
      <div style="flex: 1; margin-left: 15px; text-align: right;">
        <h1 style="font-size: 16px; font-weight: bold; color: #111827; margin: 0 0 10px 0; text-transform: uppercase;">${finalConfig.chamberName}</h1>
        <div style="border-top: 1px solid #d1d5db; margin: 10px 0;"></div>
        <p style="font-size: 12px; color: #374151; margin: 5px 0; line-height: 1.4;">${finalConfig.cnpj.replace('CNPJ: ', '')}</p>
      </div>
    </div>
  `;

  return headerHTML;
}
