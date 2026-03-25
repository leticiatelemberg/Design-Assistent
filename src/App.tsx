/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, 
  Bot, 
  User, 
  ClipboardCheck, 
  FileText, 
  Clock, 
  Info,
  ChevronRight,
  RefreshCw
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { chatWithDesignOps } from './services/geminiService';

interface Message {
  role: 'user' | 'model';
  parts: { text: string }[];
}

interface Ticket {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  status: 'Backlog' | 'Em Produção' | 'Concluído';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'chat' | 'backlog'>('chat');
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isTicketCreated, setIsTicketCreated] = useState(false);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load tickets from localStorage on mount
  useEffect(() => {
    const savedTickets = localStorage.getItem('design-ops-tickets');
    if (savedTickets) {
      try {
        setTickets(JSON.parse(savedTickets));
      } catch (e) {
        console.error("Failed to parse tickets", e);
      }
    }
  }, []);

  // Save tickets to localStorage
  useEffect(() => {
    localStorage.setItem('design-ops-tickets', JSON.stringify(tickets));
  }, [tickets]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Initial message
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          role: 'model',
          parts: [{ text: 'Olá! Sou seu **Assistente de Design** da Softplan.\n\nEstou aqui para transformar sua necessidade em um briefing técnico impecável para o nosso time de design. \n\n**Qual é a demanda que você precisa hoje?**' }]
        }
      ]);
    }
  }, []);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      role: 'user',
      parts: [{ text: input }]
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    try {
      const responseText = await chatWithDesignOps(newMessages);
      setMessages([...newMessages, { role: 'model', parts: [{ text: responseText }] }]);
    } catch (error: any) {
      console.error("Chat error:", error);
      let errorMessage = 'Desculpe, ocorreu um erro ao processar sua mensagem. Por favor, tente novamente.';
      
      if (error.message === 'API_KEY_MISSING') {
        errorMessage = '⚠️ **Erro de Configuração:** A chave da API do Gemini não foi encontrada.\n\nSe você publicou este projeto no GitHub ou em outro servidor, você precisa configurar a variável de ambiente `VITE_GEMINI_API_KEY` nas configurações do seu provedor de hospedagem ou no arquivo `.env`.';
      }
      
      setMessages([...newMessages, { 
        role: 'model', 
        parts: [{ text: errorMessage }] 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const createTicket = (briefingText: string) => {
    // Extract title from briefing (usually after 📌)
    const titleMatch = briefingText.match(/📌 Nome do projeto:\s*(.*)/i) || 
                       briefingText.match(/📌\s*(.*)/i);
    const title = titleMatch ? titleMatch[1].trim() : "Nova Demanda de Design";

    const newTicket: Ticket = {
      id: Math.random().toString(36).substr(2, 9),
      title,
      content: briefingText,
      createdAt: new Date().toLocaleString('pt-BR'),
      status: 'Backlog'
    };

    setTickets(prev => [newTicket, ...prev]);
    setIsTicketCreated(true);
    setTimeout(() => setIsTicketCreated(false), 3000);
  };

  const deleteTicket = (id: string) => {
    setTickets(prev => prev.filter(t => t.id !== id));
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50 font-sans text-slate-900 overflow-hidden">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shadow-sm z-20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-softplan rounded-xl flex items-center justify-center text-white shadow-md">
            <Bot size={24} />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight text-softplan">Assistente de Design</h1>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em]">Softplan</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button 
            onClick={() => setActiveTab('chat')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === 'chat' ? 'bg-white text-softplan shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Bot size={14} />
            Assistente
          </button>
          <button 
            onClick={() => setActiveTab('backlog')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === 'backlog' ? 'bg-white text-softplan shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <ClipboardCheck size={14} />
            Backlog
            {tickets.length > 0 && (
              <span className="bg-softplan text-white w-4 h-4 flex items-center justify-center rounded-full text-[10px]">
                {tickets.length}
              </span>
            )}
          </button>
        </nav>

        <div className="flex gap-4">
          <button 
            onClick={() => {
              if (confirm('Deseja reiniciar a conversa?')) {
                setMessages([{ role: 'model', parts: [{ text: 'Olá! Sou seu **Assistente de Design** da Softplan. Estou aqui para ajudar você a estruturar suas demandas de design.\n\nQual é a demanda de design que você precisa hoje?' }] }]);
              }
            }}
            className="p-2 text-slate-400 hover:text-softplan transition-colors bg-slate-50 rounded-lg border border-slate-200"
            title="Reiniciar conversa"
          >
            <RefreshCw size={18} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 relative overflow-hidden">
        {/* Chat View */}
        <div className={`absolute inset-0 flex flex-col transition-transform duration-500 ease-in-out ${activeTab === 'chat' ? 'translate-x-0' : '-translate-x-full'}`}>
          <main className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6">
            <div className="max-w-3xl mx-auto w-full space-y-8 pb-12">
              <AnimatePresence initial={false}>
                {messages.map((msg, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`flex gap-4 max-w-[90%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 shadow-sm border ${
                        msg.role === 'user' ? 'bg-slate-800 text-white border-slate-700' : 'bg-softplan-light text-softplan border-softplan/20'
                      }`}>
                        {msg.role === 'user' ? <User size={18} /> : <Bot size={18} />}
                      </div>
                      
                      <div className={`relative group p-5 rounded-2xl shadow-sm border transition-all ${
                        msg.role === 'user' 
                          ? 'bg-slate-800 text-white border-slate-700 rounded-tr-none' 
                          : 'bg-white text-slate-800 border-slate-200 rounded-tl-none hover:border-softplan/30'
                      }`}>
                        <div className="prose prose-slate max-w-none prose-sm md:prose-base leading-relaxed">
                          <ReactMarkdown 
                            components={{
                              p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
                              ul: ({ children }) => <ul className="list-disc pl-5 mb-3 space-y-1 text-slate-600">{children}</ul>,
                              li: ({ children }) => <li className="mb-1">{children}</li>,
                              h1: ({ children }) => <h1 className="text-xl font-bold mb-3 text-softplan">{children}</h1>,
                              h2: ({ children }) => <h2 className="text-lg font-bold mb-2 text-softplan">{children}</h2>,
                              h3: ({ children }) => <h3 className="text-xs font-black mb-2 uppercase tracking-widest text-slate-400 border-b border-slate-100 pb-1">{children}</h3>,
                              strong: ({ children }) => <strong className="font-bold text-softplan">{children}</strong>,
                              em: ({ children }) => <em className="italic text-slate-500">{children}</em>
                            }}
                          >
                            {msg.parts[0].text}
                          </ReactMarkdown>
                        </div>

                        {msg.role === 'model' && msg.parts[0].text.includes('📌') && (
                          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-3">
                            <button 
                              onClick={() => createTicket(msg.parts[0].text)}
                              disabled={isTicketCreated}
                              className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-bold text-sm transition-all shadow-sm ${
                                isTicketCreated 
                                  ? 'bg-emerald-500 text-white' 
                                  : 'bg-softplan text-white hover:bg-softplan-dark active:scale-[0.98]'
                              }`}
                            >
                              {isTicketCreated ? (
                                <>
                                  <ClipboardCheck size={18} />
                                  <span>Ticket Enviado!</span>
                                </>
                              ) : (
                                <>
                                  <FileText size={18} />
                                  <span>Gerar Ticket para Design</span>
                                </>
                              )}
                            </button>
                            <button 
                              onClick={() => {
                                navigator.clipboard.writeText(msg.parts[0].text);
                              }}
                              className="p-3 bg-slate-100 text-slate-500 rounded-xl hover:bg-slate-200 transition-colors"
                              title="Copiar Briefing"
                            >
                              <ClipboardCheck size={18} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              
              {isLoading && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex justify-start pl-13"
                >
                  <div className="flex gap-3 items-center bg-white px-5 py-3 rounded-2xl rounded-tl-none shadow-sm border border-slate-200">
                    <div className="flex gap-1.5">
                      <motion.div 
                        animate={{ y: [0, -4, 0] }} 
                        transition={{ repeat: Infinity, duration: 0.6, delay: 0 }}
                        className="w-1.5 h-1.5 bg-softplan rounded-full" 
                      />
                      <motion.div 
                        animate={{ y: [0, -4, 0] }} 
                        transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }}
                        className="w-1.5 h-1.5 bg-softplan rounded-full" 
                      />
                      <motion.div 
                        animate={{ y: [0, -4, 0] }} 
                        transition={{ repeat: Infinity, duration: 0.6, delay: 0.4 }}
                        className="w-1.5 h-1.5 bg-softplan rounded-full" 
                      />
                    </div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Processando Playbook</span>
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </main>

          {/* Input Area */}
          <footer className="bg-white border-t border-slate-200 p-4 md:p-6 shadow-[0_-8px_30px_rgb(0,0,0,0.04)]">
            <div className="max-w-3xl mx-auto relative">
              <div className="flex items-end gap-3 bg-slate-50 border border-slate-200 rounded-2xl p-2 pl-5 focus-within:border-softplan focus-within:ring-4 focus-within:ring-softplan/5 transition-all">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder="Descreva sua demanda..."
                  className="flex-1 bg-transparent border-none focus:ring-0 text-slate-800 placeholder:text-slate-400 py-3 resize-none max-h-32 min-h-[48px]"
                  rows={1}
                />
                <button
                  onClick={handleSend}
                  disabled={!input.trim() || isLoading}
                  className={`p-3.5 rounded-xl transition-all shadow-md ${
                    input.trim() && !isLoading 
                      ? 'bg-softplan text-white hover:bg-softplan-dark active:scale-95' 
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                  }`}
                >
                  <Send size={20} />
                </button>
              </div>
              <div className="mt-4 flex flex-wrap gap-6 justify-center opacity-60">
                <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                  <Clock size={14} className="text-softplan" />
                  <span>SLA Softplan</span>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                  <FileText size={14} className="text-softplan" />
                  <span>Playbook Comercial</span>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                  <Info size={14} className="text-softplan" />
                  <span>Assistente de Design</span>
                </div>
              </div>
            </div>
          </footer>
        </div>

        {/* Backlog View */}
        <div className={`absolute inset-0 bg-slate-50 transition-transform duration-500 ease-in-out overflow-y-auto ${activeTab === 'backlog' ? 'translate-x-0' : 'translate-x-full'}`}>
          <div className="max-w-5xl mx-auto p-6 md:p-10">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-2xl font-bold text-slate-800">Backlog de Design</h2>
                <p className="text-slate-500 text-sm">Visualize e gerencie as demandas geradas pelo assistente.</p>
              </div>
              <div className="bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Total de Tickets</span>
                <span className="text-xl font-black text-softplan">{tickets.length}</span>
              </div>
            </div>

            {tickets.length === 0 ? (
              <div className="bg-white border-2 border-dashed border-slate-200 rounded-3xl p-20 flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300 mb-4">
                  <FileText size={32} />
                </div>
                <h3 className="text-lg font-bold text-slate-700 mb-2">Nenhum ticket no backlog</h3>
                <p className="text-slate-400 max-w-xs">Use o assistente para gerar briefings e enviá-los para cá.</p>
                <button 
                  onClick={() => setActiveTab('chat')}
                  className="mt-6 px-6 py-3 bg-softplan text-white rounded-xl font-bold text-sm hover:bg-softplan-dark transition-all"
                >
                  Ir para o Assistente
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {tickets.map((ticket) => (
                  <motion.div 
                    key={ticket.id}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col"
                  >
                    <div className="p-5 border-b border-slate-50 flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="px-2 py-0.5 bg-softplan-light text-softplan text-[10px] font-black uppercase tracking-widest rounded-md">
                            {ticket.status}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium">{ticket.createdAt}</span>
                        </div>
                        <h3 className="font-bold text-slate-800 line-clamp-1">{ticket.title}</h3>
                      </div>
                      <button 
                        onClick={() => {
                          if(confirm('Excluir este ticket?')) deleteTicket(ticket.id);
                        }}
                        className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                      >
                        <RefreshCw size={16} className="rotate-45" />
                      </button>
                    </div>
                    <div className="p-5 flex-1 bg-slate-50/30">
                      <div className="prose prose-slate prose-xs line-clamp-6 text-slate-600">
                        <ReactMarkdown>{ticket.content}</ReactMarkdown>
                      </div>
                    </div>
                    <div className="p-4 bg-white border-t border-slate-50 flex gap-2">
                      <button 
                        onClick={() => {
                          navigator.clipboard.writeText(ticket.content);
                          alert('Briefing copiado!');
                        }}
                        className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2"
                      >
                        <ClipboardCheck size={14} />
                        Copiar Briefing
                      </button>
                      <button 
                        className="px-4 py-2 border border-softplan/20 text-softplan hover:bg-softplan-light rounded-lg text-xs font-bold transition-all"
                        onClick={() => {
                          // Could open a modal with full details
                          alert('Funcionalidade de visualização completa em breve!');
                        }}
                      >
                        Ver Detalhes
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
