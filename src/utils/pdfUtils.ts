import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { LeadData } from '@/types/lead';
import { Lead } from '@/types/lead';
import { replaceTemplatePlaceholders } from './templateUtils';
import {
  generateFullPDFTemplate,
  generateContractHeader,
  generateTermHeader,
  generateAgreementHeader,
  generatePDFHeader,
  PDFHeaderConfig,
} from './pdfHeaderUtils';

// Função para converter HeaderConfig para PDFHeaderConfig
const convertHeaderConfig = (headerConfig: any): PDFHeaderConfig => {
  if (!headerConfig) return {};

  return {
    logo_url: headerConfig.logo_url,
    chamber_name: headerConfig.chamber_name,
    address: headerConfig.address,
    cnpj: headerConfig.cnpj,
    phone: headerConfig.phone,
    customStyles: headerConfig.custom_styles,
  };
};

export interface PDFGenerationOptions {
  title?: string;
  filename?: string;
  orientation?: 'portrait' | 'landscape';
  format?: 'a4' | 'letter';
  margins?: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
  documentType?: 'contract' | 'term' | 'agreement' | 'custom';
  documentTitle?: string;
  customHeader?: string;
  headerConfig?: PDFHeaderConfig;
}

export const generateContractPDF = async (
  htmlContent: string,
  leadData: LeadData,
  options: PDFGenerationOptions = {},
): Promise<Blob> => {
  const {
    title = 'Contrato',
    filename = `contrato-${new Date().toISOString().split('T')[0]}.pdf`,
    orientation = 'portrait',
    format = 'a4',
    margins = { top: 15, bottom: 15, left: 15, right: 15 }, // Margens: 15mm em todas as direções
  } = options;

  // CONFIGURAÇÕES FIXAS PARA A4 (baseadas em dimensões conhecidas) - MOVIDAS PARA O INÍCIO
  const FIXED_HEADER_HEIGHT = 60; // Altura fixa do header (60pt)
  const FIXED_HEADER_GAP = 25; // Gap fixo entre header e conteúdo (25pt) - AUMENTADO
  const FIXED_FOOTER_GAP = 20; // Gap fixo entre conteúdo e footer (20pt) - AUMENTADO
  const FIXED_FOOTER_HEIGHT = 20; // Altura fixa do footer (20pt) - reduzido para baixar paginação

  try {
    console.log('🔍 generateContractPDF - Iniciando geração do PDF');
    console.log('🔍 generateContractPDF - HTML Content length:', htmlContent.length);

    // Criar HTML LIMPO para o conteúdo (sem conflitos CSS)
    const contentHTML = `
       <!DOCTYPE html>
       <html>
         <head>
           <meta charset="UTF-8">
           <style>
            * {
              margin: 0 !important;
              padding: 0 !important;
              box-sizing: border-box !important;
            }
            body {
              font-family: 'Times New Roman', serif;
              font-size: 12pt;
              line-height: 1.6;
              color: #000;
              background: white;
              width: 21cm;
              overflow-x: hidden;
            }
            .content {
              text-align: justify;
              word-wrap: break-word;
              overflow-wrap: break-word;
              hyphens: auto;
            }
            h1, h2, h3, h4, h5, h6 {
              font-weight: bold;
              margin-bottom: 0.5em !important;
            }
            p {
              margin-bottom: 0.5em !important;
            }
            strong {
              font-weight: bold;
            }
          </style>
        </head>
        <body>
          <div class="content">
            ${htmlContent}
          </div>
        </body>
      </html>
    `;

    console.log('🔍 generateContractPDF - HTML de conteúdo criado, length:', contentHTML.length);

    // Criar container para renderização
    const container = document.createElement('div');
    container.style.position = 'fixed';
    container.style.left = '-9999px';
    container.style.top = '0';
    container.style.width = '21cm';
    container.style.background = 'white';
    container.style.padding = '0';
    container.style.margin = '0';
    container.style.boxSizing = 'border-box';
    container.style.zIndex = '9999';
    container.style.visibility = 'visible';
    container.style.opacity = '1';
    container.style.display = 'block';
    container.style.overflow = 'hidden';
    container.style.maxWidth = '21cm';
    container.style.minWidth = '21cm';
    container.style.fontSize = '12pt';
    container.style.lineHeight = '1.6';

    container.innerHTML = contentHTML;
    document.body.appendChild(container);

    console.log('🔍 generateContractPDF - Container criado, scrollHeight:', container.scrollHeight);

    // Aguardar renderização
    await new Promise(resolve => setTimeout(resolve, 500));

    // Gerar canvas com altura completa
    const canvas = await html2canvas(container, {
      allowTaint: true,
      useCORS: true,
      logging: false,
      background: '#FFFFFF',
      height: container.scrollHeight,
      width: container.scrollWidth,
    });

    document.body.removeChild(container);

    console.log(
      '🔍 generateContractPDF - Canvas gerado, dimensions:',
      canvas.width,
      'x',
      canvas.height,
    );

    // Configurar PDF
    const pdf = new jsPDF({
      orientation,
      unit: 'pt',
      format,
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    // Converter margens para pt (1mm = 2.83465pt)
    const marginsPt = {
      top: margins.top * 2.83465,
      bottom: margins.bottom * 2.83465,
      left: margins.left * 2.83465,
      right: margins.right * 2.83465,
    };

    // Gerar cabeçalho separadamente
    console.log('🔍 generateContractPDF - options.headerConfig:', options.headerConfig);
    const convertedHeaderConfig = convertHeaderConfig(options.headerConfig);
    console.log('🔍 generateContractPDF - convertedHeaderConfig:', convertedHeaderConfig);
    const headerHtml = generatePDFHeader(convertedHeaderConfig);
    console.log('🔍 generateContractPDF - Header gerado, length:', headerHtml.length);

    // Gerar cabeçalho como imagem
    const headerContainer = document.createElement('div');
    headerContainer.innerHTML = headerHtml;
    headerContainer.style.position = 'fixed';
    headerContainer.style.left = '-9999px';
    headerContainer.style.top = '0';
    headerContainer.style.width = '21cm';
    headerContainer.style.background = 'white';
    headerContainer.style.padding = '0';
    headerContainer.style.margin = '0';
    headerContainer.style.boxSizing = 'border-box';
    headerContainer.style.zIndex = '9999';
    headerContainer.style.visibility = 'visible';
    headerContainer.style.opacity = '1';
    headerContainer.style.display = 'block';

    document.body.appendChild(headerContainer);
    await new Promise(resolve => setTimeout(resolve, 300));

    const headerCanvas = await html2canvas(headerContainer, {
      allowTaint: true,
      useCORS: true,
      logging: false,
      background: '#FFFFFF',
      height: headerContainer.scrollHeight,
      width: headerContainer.scrollWidth,
    });

    document.body.removeChild(headerContainer);

    const headerImgData = headerCanvas.toDataURL('image/png', 1.0);
    // Usar altura FIXA para consistência
    console.log(
      '🔍 generateContractPDF - Header canvas dimensions:',
      headerCanvas.width,
      'x',
      headerCanvas.height,
    );
    console.log(
      '🔍 generateContractPDF - Usando altura FIXA do header:',
      FIXED_HEADER_HEIGHT,
      'pt',
    );

    // Calcular dimensões da imagem considerando as margens
    const availableWidth = pageWidth - marginsPt.left - marginsPt.right;
    const imgWidth = availableWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    // Configurações já definidas no início da função

    // ÁREA DE CONTEÚDO FIXA para A4
    // 842pt (A4) - 42.5pt (top) - 28.3pt (bottom 10mm) - 60pt (header) - 25pt (header gap) - 20pt (footer gap) - 20pt (footer) = 646.2pt
    const FIXED_CONTENT_HEIGHT = 646; // Altura fixa da área de conteúdo (recalculada com gaps maiores)

    console.log('🔍 generateContractPDF - Configurações FIXAS A4:');
    console.log('🔍 generateContractPDF - Header height (fixed):', FIXED_HEADER_HEIGHT, 'pt');
    console.log('🔍 generateContractPDF - Header gap (fixed):', FIXED_HEADER_GAP, 'pt');
    console.log('🔍 generateContractPDF - Footer gap (fixed):', FIXED_FOOTER_GAP, 'pt');
    console.log('🔍 generateContractPDF - Footer height (fixed):', FIXED_FOOTER_HEIGHT, 'pt');
    console.log('🔍 generateContractPDF - Content area (fixed):', FIXED_CONTENT_HEIGHT, 'pt');

    console.log('🔍 generateContractPDF - Available width:', availableWidth, 'pt');
    console.log(
      '🔍 generateContractPDF - Content image dimensions:',
      imgWidth,
      'x',
      imgHeight,
      'pt',
    );

    // Calcular número de páginas necessárias usando altura FIXA
    const numPages = Math.ceil(imgHeight / FIXED_CONTENT_HEIGHT);

    console.log('🔍 generateContractPDF - Number of pages needed:', numPages);

    // Adicionar páginas
    for (let i = 0; i < numPages; i++) {
      if (i > 0) {
        pdf.addPage();
      }

      // Adicionar cabeçalho em cada página (usando altura FIXA)
      pdf.addImage(
        headerImgData,
        'PNG',
        marginsPt.left,
        marginsPt.top,
        pageWidth - marginsPt.left - marginsPt.right,
        FIXED_HEADER_HEIGHT, // Usar altura fixa
        undefined,
        'FAST',
      );

      // Calcular qual porção do canvas renderizar nesta página (usando altura FIXA)
      const sourceY = i * FIXED_CONTENT_HEIGHT * (canvas.height / imgHeight);
      const sourceHeight = Math.min(
        FIXED_CONTENT_HEIGHT * (canvas.height / imgHeight),
        canvas.height - sourceY,
      );

      console.log(
        `🔍 generateContractPDF - Página ${i + 1}: sourceY=${sourceY.toFixed(2)}, sourceHeight=${sourceHeight.toFixed(2)}, canvas.height=${canvas.height}`,
      );

      // Criar uma nova imagem para esta página
      const pageCanvas = document.createElement('canvas');
      const ctx = pageCanvas.getContext('2d');
      pageCanvas.width = canvas.width;
      pageCanvas.height = sourceHeight;

      if (ctx) {
        // Extrair a porção correta do canvas original
        ctx.drawImage(
          canvas,
          0,
          sourceY,
          canvas.width,
          sourceHeight,
          0,
          0,
          canvas.width,
          sourceHeight,
        );
        const pageImgData = pageCanvas.toDataURL('image/png', 1.0);

        // Posicionar conteúdo usando configurações FIXAS
        const contentYPosition = marginsPt.top + FIXED_HEADER_HEIGHT + FIXED_HEADER_GAP;
        const contentHeight = sourceHeight * (imgWidth / canvas.width);

        pdf.addImage(
          pageImgData,
          'PNG',
          marginsPt.left,
          contentYPosition,
          imgWidth,
          contentHeight,
          undefined,
          'FAST',
        );

        console.log(
          `🔍 generateContractPDF - Página ${i + 1}: contentYPosition=${contentYPosition.toFixed(2)}pt, contentHeight=${contentHeight.toFixed(2)}pt`,
        );
      }

      // Adicionar número da página no footer (usando altura FIXA)
      const pageNumText = `Página ${i + 1} de ${numPages}`;
      pdf.setFontSize(10);
      const textWidth = (pdf.getStringUnitWidth(pageNumText) * 10) / pdf.internal.scaleFactor;
      const footerYPosition = pageHeight - marginsPt.bottom - FIXED_FOOTER_HEIGHT + 10; // 10pt acima da área do footer
      pdf.text(pageNumText, pageWidth - marginsPt.right - textWidth, footerYPosition);

      console.log('🔍 generateContractPDF - Página', i + 1, 'concluída');
    }

    console.log('✅ generateContractPDF - PDF gerado com sucesso!');
    return pdf.output('blob');
  } catch (error) {
    console.error('❌ Erro ao gerar PDF:', error);
    throw new Error(`Erro ao gerar PDF do contrato: ${error.message}`);
  }
};

export const generatePDFFromTemplate = async (
  templateHtml: string,
  leadData: LeadData,
  options: PDFGenerationOptions = {},
): Promise<Blob> => {
  // Converter LeadData para Lead (adicionando campos obrigatórios)
  const lead: Lead = {
    ...leadData,
    id: leadData.claimant_name || 'temp-id', // ID temporário
    claimant_email: leadData.claimant_name + '@temp.com', // Email temporário
    claimant_whatsapp: '(00) 00000-0000', // WhatsApp temporário
  };

  // Substituir placeholders no template
  const processedHtml = replaceTemplatePlaceholders(templateHtml, lead);

  // Determinar o título do documento
  let documentTitle = options.documentTitle || 'Documento';

  switch (options.documentType) {
    case 'contract':
      documentTitle = 'CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE MEDIAÇÃO E ARBITRAGEM EXTRAJUDICIAL';
      break;
    case 'term':
      documentTitle = 'TERMO DE COMPROMISSO';
      break;
    case 'agreement':
      documentTitle = 'ACORDO DE MEDIAÇÃO';
      break;
    default:
      break;
  }

  // Gerar cabeçalho
  const convertedHeaderConfig = convertHeaderConfig(options.headerConfig);
  const header = generatePDFHeader(convertedHeaderConfig);

  // Criar uma estrutura HTML otimizada com CSS profissional
  // IMPORTANTE: SEM padding aqui - as margens são aplicadas apenas no PDF
  const simpleTemplate = `
    <div style="
      font-family: 'Times New Roman', serif;
      font-size: 12pt;
      line-height: 1.6;
      color: #000;
      background: white;
      padding: 0;
      margin: 0;
      width: 21cm;
      min-height: 29.7cm;
      box-sizing: border-box;
      text-align: justify;
    ">
      <style>
        body {
          margin: 0;
          padding: 0;
          font-family: 'Times New Roman', serif;
          font-size: 12pt;
          line-height: 1.6;
          color: #000;
        }
        h1, h2, h3, h4, h5, h6 {
          font-weight: bold;
          margin: 0.8em 0 0.4em 0;
          page-break-after: avoid;
          text-align: center;
        }
        p {
          margin: 0.4em 0;
          text-align: justify;
          page-break-inside: avoid;
          orphans: 2;
          widows: 2;
          max-width: 100%;
          box-sizing: border-box;
          word-wrap: break-word;
          overflow-wrap: break-word;
          hyphens: auto;
        }
        strong {
          font-weight: bold;
        }
        .header {
          text-align: center;
          margin-bottom: 1.5em;
          border-bottom: 2px solid #000;
          padding-bottom: 0.8em;
        }
        .content {
          text-align: justify;
          padding: 0;
          margin: 0;
          width: 100%;
          max-width: 100%;
          box-sizing: border-box;
          overflow-x: hidden;
          word-wrap: break-word;
          overflow-wrap: break-word;
        }
        .signature-section {
          margin-top: 2em;
          page-break-inside: avoid;
        }
        .signature-line {
          border-top: 1px solid #000;
          margin-top: 1.5em;
          padding-top: 0.4em;
          text-align: center;
        }
        .page-break {
          page-break-before: always;
        }
        .no-break {
          page-break-inside: avoid;
        }
        .document-title {
          font-size: 16pt;
          font-weight: bold;
          text-align: center;
          margin: 0.8em 0 0.8em 0;
          text-transform: uppercase;
          page-break-after: avoid;
        }
        .document-content {
          padding: 0;
          margin: 0;
          text-align: justify;
          box-sizing: border-box;
          width: 100%;
          max-width: 100%;
          overflow-x: hidden;
          word-wrap: break-word;
          overflow-wrap: break-word;
        }
      </style>
      
      <div class="document-content">
        ${processedHtml}
      </div>
    </div>
  `;

  // Gerar PDF com template simplificado
  return generateContractPDF(simpleTemplate, leadData, options);
};

const formatFullAddress = (data: LeadData, isClaimant: boolean): string => {
  const prefix = isClaimant ? 'claimant' : 'respondent';
  const street = data[`${prefix}_street` as keyof LeadData] as string;
  const number = data[`${prefix}_number` as keyof LeadData] as string;
  const complement = data[`${prefix}_complement` as keyof LeadData] as string;
  const neighborhood = data[`${prefix}_neighborhood` as keyof LeadData] as string;
  const city = data[`${prefix}_city` as keyof LeadData] as string;
  const state = data[`${prefix}_state` as keyof LeadData] as string;
  const cep = data[`${prefix}_cep` as keyof LeadData] as string;

  const parts = [street, number, complement, neighborhood, city, state, cep].filter(Boolean);
  return parts.join(', ');
};

const formatCauseValue = (value?: number | string): string => {
  if (!value) return 'a combinar';
  const numValue = typeof value === 'string' ? parseFloat(value) : value;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(numValue);
};

const formatDate = (date: Date): string => {
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
};
