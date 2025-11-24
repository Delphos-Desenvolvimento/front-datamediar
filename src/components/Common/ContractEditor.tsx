import React, { useState, useCallback, useEffect } from 'react';
import QuillEditor from './QuillEditor';
import { X } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Lead, LeadData } from '@/types/lead';

interface ContractEditorProps {
  open: boolean;
  onClose: () => void;
  lead: Lead | null;
}

const ContractEditor: React.FC<ContractEditorProps> = ({ open, onClose, lead }) => {
  const [content, setContent] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [leadData, setLeadData] = useState<LeadData | null>(null);

  // Função para formatar os dados do lead
  const formatLeadData = useCallback((lead: Lead): LeadData => ({
    claimant_name: lead.claimant_name || '',
    claimant_document: lead.claimant_document || '',
    claimant_cep: lead.claimant_cep,
    claimant_street: lead.claimant_street,
    claimant_number: lead.claimant_number,
    claimant_complement: lead.claimant_complement,
    claimant_neighborhood: lead.claimant_neighborhood,
    claimant_city: lead.claimant_city,
    claimant_state: lead.claimant_state,
    respondent_name: lead.respondent_name,
    respondent_document: lead.respondent_document,
    cause_value: lead.cause_value,
    conflict_type: lead.conflict_type,
    description: lead.description,
    created_at: lead.created_at
  }), []);

  // Verifica se o conteúdo está vazio (apenas tags HTML vazias ou espaços em branco)
  const isContentEmpty = !content || content.replace(/<[^>]*>|&nbsp;|\s/g, '').length === 0;

  // Atualiza os dados do lead quando o componente é aberto
  useEffect(() => {
    if (open && lead) {
      setLeadData(formatLeadData(lead));
      setIsLoading(false);
    }
  }, [open, lead, formatLeadData]);

  const handleDownloadPdf = async () => {
    const editorElement = document.querySelector('.ql-editor') as HTMLElement;
    if (!editorElement) {
      console.error('Elemento do editor não encontrado para geração do PDF.');
      return;
    }

    try {
      // Criar um clone do elemento para evitar afetar o DOM original
      const element = editorElement.cloneNode(true) as HTMLElement;
      
      // Ajustar estilos para melhor visualização no PDF
      element.style.width = '21cm';
      element.style.padding = '2.5cm';
      element.style.margin = '0 auto';
      element.style.boxSizing = 'border-box';
      element.style.backgroundColor = 'white';
      element.style.boxShadow = 'none';
      element.style.fontFamily = 'Arial, sans-serif';
      element.style.lineHeight = '1.6';
      
      // Criar um container para o conteúdo
      const container = document.createElement('div');
      container.style.position = 'absolute';
      container.style.left = '-9999px';
      container.style.width = '21cm';
      container.style.padding = '0';
      container.style.margin = '0';
      container.style.backgroundColor = 'white';
      container.appendChild(element);
      document.body.appendChild(container);

      // Configuração do html2canvas com tipagem correta
      const canvas = await html2canvas(element, {
        // Opções padrão do html2canvas
        allowTaint: true,
        useCORS: true,
        logging: false,
        // @ts-expect-error - A propriedade scale não está na tipagem mas é suportada
        scale: 2, // Aumenta a qualidade da imagem
        // @ts-expect-error - A propriedade ignoreElements não está na tipagem mas é suportada
        ignoreElements: (el: Element) => el.tagName === 'IFRAME',
        // Configurações de renderização
        backgroundColor: '#FFFFFF',
        removeContainer: false,
        x: 0,
        y: 0,
        scrollX: 0,
        scrollY: 0,
        // @ts-expect-error - A propriedade windowWidth não está na tipagem mas é suportada
        windowWidth: element.scrollWidth,
        // @ts-expect-error - A propriedade windowHeight não está na tipagem mas é suportada
        windowHeight: element.scrollHeight
      } as any); // Usando 'as any' para contornar limitações de tipagem

      // Remover o container
      document.body.removeChild(container);

      // Configurar o PDF com margens
      const imgData = canvas.toDataURL('image/png', 1.0);
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      
      // Definir margens (em mm)
      const marginLeft = 20;
      const marginRight = 20;
      const marginTop = 20;
      const marginBottom = 20;
      
      // Dimensões da página
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      
      // Dimensões da imagem (largura máxima considerando margens)
      const imgWidth = pageWidth - marginLeft - marginRight;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      // Posição inicial
      let heightLeft = imgHeight;
      let position = marginTop;
      let pageNumber = 1;
      
      // Adicionar a primeira página
      pdf.addImage(imgData, 'PNG', marginLeft, position, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= (pageHeight - marginTop - marginBottom);

      // Adicionar novas páginas se necessário
      while (heightLeft >= -pageHeight) {
        pdf.addPage();
        pageNumber++;
        
        // Calcular a posição para a próxima página
        position = marginTop - (pageHeight - marginTop - marginBottom - heightLeft);
        
        // Adicionar a imagem na nova página
        pdf.addImage(
          imgData,
          'PNG',
          marginLeft,
          position,
          imgWidth,
          imgHeight,
          undefined,
          'FAST'
        );
        
        // Atualizar a altura restante
        heightLeft -= (pageHeight - marginTop - marginBottom);
        
        // Adicionar número da página no rodapé
        const pageNumText = `Página ${pageNumber}`;
        const textWidth = pdf.getStringUnitWidth(pageNumText) * pdf.getFontSize() / pdf.internal.scaleFactor;
        pdf.text(
          pageNumText,
          pageWidth - marginRight - textWidth,
          pageHeight - 10
        );
      }

      // Salvar o PDF
      pdf.save(`contrato-${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (error) {
      console.error('Erro ao gerar PDF:', error);
      alert('Ocorreu um erro ao gerar o PDF. Por favor, tente novamente.');
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-2xl relative">
        <button onClick={onClose} className="absolute top-2 right-2 text-gray-600 hover:text-black">
          <X className="w-6 h-6" />
        </button>
        <h2 className="text-xl font-bold mb-4">Editor de Contrato</h2>
        {lead && (
          <div className="mb-4 p-3 bg-gray-50 rounded border border-gray-200">
            <h3 className="font-semibold text-gray-700 mb-2">Dados do Lead:</h3>
            <p className="text-sm">
              <span className="font-medium">Requerente:</span> {lead.claimant_name}
              {lead.respondent_name && (
                <>
                  <br /><span className="font-medium">Requerido:</span> {lead.respondent_name}
                </>
              )}
            </p>
          </div>
        )}
        <QuillEditor 
          value={content} 
          onChange={setContent} 
          placeholder="Digite o contrato..." 
          leadData={leadData}
        />

        <div className="relative z-10 flex justify-end gap-2 bg-white pt-4">
          <button
            onClick={handleDownloadPdf}
            disabled={isContentEmpty}
            className={`px-4 py-2 rounded text-white ${
              isContentEmpty 
                ? 'bg-blue-300 cursor-not-allowed' 
                : 'bg-blue-500 hover:bg-blue-700'
            }`}
          >
            Baixar PDF
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300 text-gray-800"
          >
            Cancelar
          </button>
          <button
            onClick={() => {
              console.log('Contrato salvo:', content);
              onClose();
            }}
            disabled={isContentEmpty}
            className={`px-4 py-2 rounded ${
              isContentEmpty 
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                : 'bg-brand-gold text-[#4A3B2B] hover:bg-[#4A3B2B] hover:text-white'
            }`}
          >
            Salvar
          </button>
        </div>
      </div>
    </div>
  );
};

export default ContractEditor;
