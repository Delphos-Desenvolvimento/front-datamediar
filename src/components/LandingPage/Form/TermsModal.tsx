import React from 'react';

interface TermsModalProps {
  open: boolean;
  onClose: () => void;
  onAccept: () => void;
  onReject: () => void;
}

const TermsModal: React.FC<TermsModalProps> = ({ open, onClose, onAccept, onReject }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-xl p-8 max-w-2xl w-full mx-4 relative flex flex-col animate-fade-in overflow-y-auto max-h-[90vh]">
        <button
          className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 text-2xl font-bold"
          onClick={onClose}
          aria-label="Fechar"
        >
          ×
        </button>
        <h2 className="text-lg font-bold mb-4 text-center">
          Termos e Condições de Uso da Plataforma DATA MEDIAR
        </h2>
        <div className="prose prose-sm max-w-none text-gray-700 whitespace-pre-line flex-1">
          {`
1. Aceitação dos Termos
Ao preencher e enviar o formulário de registro de conflito nesta plataforma, o usuário declara que leu, compreendeu e concorda integralmente com os presentes Termos e Condições de uso e com a Política de Privacidade do DATA MEDIAR – Plataforma Privada de Mediação e Arbitragem Extrajudicial.

2. Finalidade da Plataforma
O DATA MEDIAR é uma Plataforma extrajudicial que atua na prevenção e resolução de conflitos, por meio da mediação e arbitragem, com base na Lei nº 13.140/2015 (Lei de Mediação) e na Lei nº 9.307/1996 (Lei de Arbitragem). A plataforma digital oferece aos usuários a possibilidade de: 
- Registrar procedimentos de mediação ou arbitragem;
- Acompanhar casos em andamento;
- Encaminhar propostas, documentos e manifestações;
- Participar de sessões de forma remota e segura.

3. Coleta e Tratamento de Dados Pessoais
O cadastro do procedimento é gratuito, sendo o pagamento exigido apenas após a geração de um efeito jurídico. Para dar início a um procedimento, o usuário deverá informar dados pessoais próprios ou de terceiros envolvidos no conflito (requerente e/ou requerido), incluindo: 
- Nome completo;
- E-mail;
- CPF ou CNPJ;
- Endereço;
- Número de telefone;
- Informações sobre o conflito.
Esses dados são coletados com a finalidade exclusiva de viabilizar a mediação e/ou arbitragem, conforme previsto em lei, e serão tratados com base nos princípios da necessidade, finalidade, segurança e confidencialidade, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).

4. Compartilhamento de Dados
Os dados fornecidos poderão ser compartilhados com:
- Profissionais credenciados da Plataforma (mediadores, árbitros, conciliadores);
- Advogados ou representantes legais das partes (quando autorizado);
- Equipe técnica responsável pelo suporte e andamento dos procedimentos.
Não haverá compartilhamento para fins comerciais ou promocionais.

5. Consentimento
Ao marcar a opção "Li e concordo com os termos e condições", o usuário declara:
- Estar ciente da coleta e uso dos dados informados;
- Ser responsável pelas informações prestadas;
- Concordar com o tratamento e compartilhamento dos dados nos limites aqui definidos;
- Reconhecer a validade jurídica do processo extrajudicial conduzido pelo DATA MEDIAR.
- Estar ciente de que, caso haja efeito jurídico (como: termo de prejudicada, termo de infrutífera, termo de acordo, homologação ou sentença arbitral), será devido o pagamento do valor correspondente ao serviço, conforme estipulado no contrato de prestação de serviço da Plataforma.
- Declaro que autorizo a equipe da DATA MEDIAR a entrar em contato por WhatsApp, e-mail ou telefone para dar andamento ao meu procedimento.

6. Responsabilidade
O usuário declara que:
- As informações fornecidas são verdadeiras e foram inseridas com boa-fé;
- Está ciente de que o uso indevido da plataforma pode resultar em responsabilização civil e criminal;
- Respeitará a conduta ética e respeitosa durante todo o procedimento.

7. Alterações dos Termos
O DATA MEDIAR se reserva o direito de atualizar ou modificar estes termos, a qualquer momento, sem aviso prévio. Recomenda-se consulta periódica a esta seção.

8. Contato
Dúvidas ou solicitações podem ser encaminhadas para:
📧 contato@datamediar.com.br
Última atualização: 11/06/2025 às 12h
`}
        </div>
        <div className="flex gap-4 mt-6 pt-4 border-t border-gray-200">
          <button
            onClick={onReject}
            className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors font-medium"
          >
            Rejeitar
          </button>
          <button
            onClick={onAccept}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            Aceitar
          </button>
        </div>
      </div>
    </div>
  );
};

export default TermsModal;
