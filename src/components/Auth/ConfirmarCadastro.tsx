import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'react-toastify';

const apiBaseUrl = import.meta.env.VITE_API_URL;

interface ErrorResponse {
  message: string;
  error: string;
  statusCode: number;
}

export default function ConfirmarCadastro() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showSenha, setShowSenha] = useState(false);
  const [showConfirmarSenha, setShowConfirmarSenha] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro('');
    if (!senha || senha.length < 6) {
      setErro('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (senha !== confirmarSenha) {
      setErro('As senhas não coincidem.');
      return;
    }
    setLoading(true);
    try {
      await axios.post(`${apiBaseUrl}/leads/confirmar-cadastro`, { token, senha });
      setSucesso(true);
      toast.success('Cadastro confirmado com sucesso!');
      setTimeout(() => navigate('/'), 2000);
    } catch (err) {
      const error = err as { response?: { data: ErrorResponse } };
      if (error.response?.data?.message === 'Já existe um usuário com este e-mail') {
        toast.error('Este e-mail já está cadastrado. Por favor, faça login ou use outro e-mail.');
        setTimeout(() => navigate('/login'), 2000);
      } else {
        setErro('Token inválido, expirado ou erro ao confirmar cadastro.');
        toast.error('Erro ao confirmar cadastro. Por favor, tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (sucesso) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
        <img src="/images/datamediar.png" alt="Logo DataMediar" className="w-32 mb-6" />
        <h1 className="text-2xl font-bold mb-4 text-brand-gold">Cadastro confirmado!</h1>
        <p className="text-gray-700">Redirecionando para a página inicial...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 px-4">
      <img src="/images/datamediar.png" alt="Logo DataMediar" className="w-32 mb-6" />
      <div className="bg-white rounded-xl shadow-lg p-8 w-full max-w-sm flex flex-col items-center">
        <h1 className="text-2xl font-bold mb-4 text-brand-gold">Defina sua senha</h1>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 w-full">
          <div className="relative">
            <input
              type={showSenha ? 'text' : 'password'}
              placeholder="Senha"
              value={senha}
              onChange={e => setSenha(e.target.value)}
              className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-gold w-full pr-10"
              minLength={6}
              required
            />
            <button
              type="button"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
              onClick={() => setShowSenha(s => !s)}
              tabIndex={-1}
            >
              {showSenha ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
          <div className="relative">
            <input
              type={showConfirmarSenha ? 'text' : 'password'}
              placeholder="Confirmar Senha"
              value={confirmarSenha}
              onChange={e => setConfirmarSenha(e.target.value)}
              className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-gold w-full pr-10"
              minLength={6}
              required
            />
            <button
              type="button"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
              onClick={() => setShowConfirmarSenha(s => !s)}
              tabIndex={-1}
            >
              {showConfirmarSenha ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
          {erro && <div className="text-red-500 text-sm text-center">{erro}</div>}
          <button
            type="submit"
            disabled={loading}
            className="bg-brand-gold text-white rounded px-4 py-2 font-semibold hover:bg-yellow-600 transition disabled:opacity-60"
          >
            {loading ? 'Confirmando...' : 'Confirmar'}
          </button>
        </form>
      </div>
    </div>
  );
}
