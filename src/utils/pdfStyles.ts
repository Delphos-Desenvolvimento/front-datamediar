/**
 * Estilos CSS otimizados para geração de PDF com Puppeteer
 * Estes estilos garantem layout profissional e consistente
 */

export const PDF_STYLES = `
  /* Reset e configurações base */
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    text-align: justify !important;
  }

  body {
    font-family: 'Times New Roman', serif;
    font-size: 12pt;
    line-height: 1.5;
    color: #000;
    background: white;
    margin: 0;
    padding: 0;
  }

  /* Container principal */
  .pdf-container {
    width: 21cm;
    min-height: 29.7cm;
    margin: 0 auto;
    padding: 3cm 3cm 3cm 3cm; /* Margens dobradas: 30mm em todas as direções */
    background: white;
    position: relative;
  }

  /* Cabeçalho profissional */
  .pdf-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 2cm;
    padding-bottom: 1cm;
    border-bottom: 2px solid #333;
    page-break-inside: avoid;
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 1cm;
    flex: 0 0 auto;
  }

  .header-logo {
    width: 3cm;
    height: 2.5cm;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, #1e40af, #3b82f6);
    border-radius: 0.3cm;
    color: white;
    font-weight: bold;
    font-size: 14pt;
    text-align: center;
    line-height: 1.2;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  }

  .header-brand {
    display: flex;
    flex-direction: column;
  }

  .brand-name {
    font-size: 16pt;
    font-weight: bold;
    color: #1e40af;
    margin-bottom: 0.2cm;
  }

  .brand-subtitle {
    font-size: 10pt;
    color: #6b7280;
    font-style: italic;
  }

  .header-right {
    flex: 1;
    margin-left: 2cm;
    text-align: right;
  }

  .chamber-name {
    font-size: 14pt;
    font-weight: bold;
    color: #1f2937;
    margin-bottom: 0.3cm;
    text-transform: uppercase;
    letter-spacing: 0.5pt;
  }

  .chamber-info {
    font-size: 10pt;
    color: #374151;
    line-height: 1.4;
  }

  .chamber-info p {
    margin: 0.1cm 0;
  }

  /* Título do documento */
  .document-title {
    text-align: center;
    font-size: 16pt;
    font-weight: bold;
    margin: 1cm 0 1.5cm 0;
    text-transform: uppercase;
    letter-spacing: 1pt;
    color: #1f2937;
    page-break-after: avoid;
  }

  /* Conteúdo do documento */
  .document-content {
    font-size: 12pt;
    line-height: 1.6;
    text-align: justify !important;
    margin-bottom: 1cm;
  }
  
  /* Forçar justificação em todos os elementos de texto */
  p, div, span, h1, h2, h3, h4, h5, h6, li, td, th {
    text-align: justify !important;
  }
  
  /* Exceções para elementos que devem ficar centralizados */
  .document-title, .header, .signature-line, .page-number {
    text-align: center !important;
  }

  .document-content p {
    margin-bottom: 0.5cm;
    text-indent: 1cm;
    text-align: justify;
    word-wrap: break-word;
    overflow-wrap: break-word;
    hyphens: auto;
  }

  .document-content h1,
  .document-content h2,
  .document-content h3 {
    font-weight: bold;
    margin: 1cm 0 0.5cm 0;
    color: #1f2937;
    page-break-after: avoid;
  }

  .document-content h1 {
    font-size: 14pt;
    text-transform: uppercase;
  }

  .document-content h2 {
    font-size: 13pt;
  }

  .document-content h3 {
    font-size: 12pt;
  }

  /* Cláusulas */
  .clause {
    margin-bottom: 1cm;
    page-break-inside: avoid;
  }

  .clause-title {
    font-weight: bold;
    font-size: 12pt;
    margin-bottom: 0.5cm;
    color: #1f2937;
  }

  .clause-content {
    text-indent: 1cm;
    margin-bottom: 0.5cm;
  }

  /* Dados pessoais */
  .personal-data {
    background: #f8fafc;
    border-left: 4px solid #3b82f6;
    padding: 0.5cm;
    margin: 0.5cm 0;
    border-radius: 0.2cm;
  }

  .personal-data strong {
    color: #1e40af;
  }

  /* Assinaturas */
  .signatures {
    margin-top: 2cm;
    page-break-inside: avoid;
  }

  .signature-line {
    border-top: 1px solid #000;
    width: 6cm;
    margin-top: 1cm;
    text-align: center;
    font-size: 10pt;
  }

  /* Numeração de páginas */
  .page-number {
    position: fixed;
    bottom: 1cm;
    right: 2cm;
    font-size: 10pt;
    color: #6b7280;
  }

  /* Quebras de página */
  .page-break {
    page-break-before: always;
  }

  .no-break {
    page-break-inside: avoid;
  }

  /* Tabelas */
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 0.5cm 0;
    page-break-inside: avoid;
  }

  th, td {
    border: 1px solid #d1d5db;
    padding: 0.3cm;
    text-align: justify !important;
    font-size: 10pt;
  }

  th {
    background: #f3f4f6;
    font-weight: bold;
    color: #374151;
  }

  /* Listas */
  ul, ol {
    margin: 0.5cm 0;
    padding-left: 1cm;
  }

  li {
    margin-bottom: 0.2cm;
  }

  /* Destaques */
  .highlight {
    background: #fef3c7;
    padding: 0.1cm 0.2cm;
    border-radius: 0.1cm;
  }

  .important {
    font-weight: bold;
    color: #dc2626;
  }

  /* Responsividade para PDF */
  @media print {
    .pdf-container {
      width: 21cm;
      height: 29.7cm;
      margin: 0;
      padding: 2cm 3cm 2cm 3cm;
    }
    
    .page-break {
      page-break-before: always;
    }
    
    .no-break {
      page-break-inside: avoid;
    }
  }
`;

/**
 * Processa o conteúdo HTML para aplicar classes CSS apropriadas
 */
export const processContentForPDF = (content: string): string => {
  let processedContent = content;

  // Adicionar classes CSS para cláusulas
  processedContent = processedContent.replace(
    /<h[1-6][^>]*>(CLÁUSULA[^<]*)<\/h[1-6]>/gi,
    '<h2 class="clause-title">$1</h2>',
  );

  // Adicionar classes para parágrafos
  processedContent = processedContent.replace(/<p([^>]*)>/g, '<p$1 class="clause-content">');

  // Adicionar classes para dados pessoais
  processedContent = processedContent.replace(
    /<strong>([^<]*(?:CPF|CNPJ|RG|Endereço|Telefone|Email)[^<]*)<\/strong>/gi,
    '<div class="personal-data"><strong>$1</strong></div>',
  );

  // Adicionar classes para listas
  processedContent = processedContent.replace(/<ul([^>]*)>/g, '<ul$1 class="document-list">');

  processedContent = processedContent.replace(/<ol([^>]*)>/g, '<ol$1 class="document-list">');

  // Adicionar classes para tabelas
  processedContent = processedContent.replace(
    /<table([^>]*)>/g,
    '<table$1 class="document-table">',
  );

  return processedContent;
};

/**
 * Gera HTML completo com estilos otimizados para PDF
 */
export const generatePDFHTML = (
  content: string,
  headerConfig: any,
  documentTitle: string,
  documentType: 'contract' | 'term' | 'agreement' | 'custom' = 'custom',
): string => {
  // Processar conteúdo para aplicar classes CSS
  const processedContent = processContentForPDF(content);

  const logoHtml = headerConfig?.logo_url
    ? `<img src="${headerConfig.logo_url}" alt="DATA Mediar" style="width: 100%; height: 100%; object-fit: contain;" />`
    : `<div style="display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; font-size: 12pt; font-weight: bold; text-align: center; line-height: 1.2;">
        DATA<br>MEDIAR
      </div>`;

  return `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${documentTitle}</title>
      <style>
        ${PDF_STYLES}
      </style>
    </head>
    <body>
      <div class="pdf-container">
        <!-- Cabeçalho -->
        <div class="pdf-header">
          <div class="header-left">
            <div class="header-logo">
              ${logoHtml}
            </div>
            <div class="header-brand">
              <div class="brand-name">DATA Mediar</div>
              <div class="brand-subtitle">Câmara de Mediação e Arbitragem</div>
            </div>
          </div>
          <div class="header-right">
            <div class="chamber-name">${headerConfig?.chamber_name || 'CÂMARA DE MEDIAÇÃO E ARBITRAGEM - DATA MEDIAR'}</div>
            <div class="chamber-info">
              <p>${headerConfig?.address || 'R. JOÃO EMÍLIO FALCÃO, 603 - FÁTIMA, TERESINA - PI, 64049-480'}</p>
              <p>${headerConfig?.cnpj || 'CNPJ: 61.180.904/0001-30'} - ${headerConfig?.phone || '(86) 8159-4807'}</p>
            </div>
          </div>
        </div>

        <!-- Título do documento -->
        <h1 class="document-title">${documentTitle}</h1>

        <!-- Conteúdo do documento -->
        <div class="document-content">
          ${processedContent}
        </div>

        <!-- Área para assinaturas -->
        <div class="signatures">
          <div style="display: flex; justify-content: space-between; margin-top: 2cm;">
            <div class="signature-line">
              <p>Assinatura do Contratante</p>
            </div>
            <div class="signature-line">
              <p>Assinatura da Câmara</p>
            </div>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;
};
