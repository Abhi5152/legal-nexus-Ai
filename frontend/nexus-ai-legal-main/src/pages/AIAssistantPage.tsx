import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useCanPerformAction, useSubscription, useTrackAIChatUsage } from '@/hooks/useSubscription';
import { UpgradePrompt } from '@/components/UpgradePrompt';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  Send,
  Bot,
  User,
  Sparkles,
  Scale,
  BookOpen,
  AlertTriangle,
  Lightbulb,
  History,
  Trash2,
  Loader2,
  Plus,
  MessageCircle,
  FileText,
  Search,
  Gavel,
  ChevronRight,
  PanelLeftClose,
  PanelLeft,
} from 'lucide-react';
import { useCases } from '@/hooks/useCases';
import {
  useConversations,
  useConversation,
  useCreateConversation,
  useSaveMessage,
  useDeleteConversation,
  useUpdateConversationTitle,
} from '@/hooks/useChatHistory';
import { ChatMessage as ChatMessageType } from '@/types';
import { cn } from '@/lib/utils';
import { AIMessageContent } from '@/components/AIMessageContent';
import { format, formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

const sampleQuestions = [
  'Explain Section 420 of IPC and its punishment',
  'What are the grounds for divorce under Hindu Marriage Act?',
  'Supreme Court of India helpline number',
  'What is anticipatory bail under CrPC Section 438?',
  'Explain the concept of Res Judicata',
  'What are grounds for quashing FIR?',
];

const quickActions = [
  { icon: FileText, label: 'Draft Legal Notice', prompt: 'Help me draft a legal notice template for' },
  { icon: Gavel, label: 'Explain Section', prompt: 'Explain the following section in detail:' },
  { icon: Search, label: 'Find Precedents', prompt: 'Find relevant case laws and precedents for' },
  { icon: BookOpen, label: 'Procedural Steps', prompt: 'What are the step-by-step procedures for' },
];

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/legal-assistant-chat`;

type Message = { role: 'user' | 'assistant'; content: string };

async function streamChat({
  messages,
  caseContext,
  onDelta,
  onDone,
  onError,
}: {
  messages: Message[];
  caseContext?: object;
  onDelta: (deltaText: string) => void;
  onDone: () => void;
  onError: (error: string) => void;
}) {
  try {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !session) {
      onError('Please sign in to use the AI assistant');
      return;
    }

    const resp = await fetch(CHAT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ messages, caseContext }),
    });

    if (!resp.ok) {
      const errorData = await resp.json().catch(() => ({ error: 'Unknown error' }));
      console.error('AI API error:', resp.status, errorData);
      onError(errorData.error || `Error ${resp.status}: Failed to get AI response`);
      return;
    }

    if (!resp.body) {
      onError('No response body received');
      return;
    }

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let textBuffer = '';
    let streamDone = false;

    while (!streamDone) {
      const { done, value } = await reader.read();
      if (done) break;
      textBuffer += decoder.decode(value, { stream: true });

      let newlineIndex: number;
      while ((newlineIndex = textBuffer.indexOf('\n')) !== -1) {
        let line = textBuffer.slice(0, newlineIndex);
        textBuffer = textBuffer.slice(newlineIndex + 1);

        if (line.endsWith('\r')) line = line.slice(0, -1);
        if (line.startsWith(':') || line.trim() === '') continue;
        if (!line.startsWith('data: ')) continue;

        const jsonStr = line.slice(6).trim();
        if (jsonStr === '[DONE]') {
          streamDone = true;
          break;
        }

        try {
          const parsed = JSON.parse(jsonStr);
          const content = parsed.choices?.[0]?.delta?.content as string | undefined;
          if (content) onDelta(content);
        } catch {
          textBuffer = line + '\n' + textBuffer;
          break;
        }
      }
    }

    if (textBuffer.trim()) {
      for (let raw of textBuffer.split('\n')) {
        if (!raw) continue;
        if (raw.endsWith('\r')) raw = raw.slice(0, -1);
        if (raw.startsWith(':') || raw.trim() === '') continue;
        if (!raw.startsWith('data: ')) continue;
        const jsonStr = raw.slice(6).trim();
        if (jsonStr === '[DONE]') continue;
        try {
          const parsed = JSON.parse(jsonStr);
          const content = parsed.choices?.[0]?.delta?.content as string | undefined;
          if (content) onDelta(content);
        } catch { /* ignore */ }
      }
    }

    onDone();
  } catch (error) {
    console.error('Stream error:', error);
    onError(error instanceof Error ? error.message : 'Connection failed');
  }
}

const getWelcomeMessage = (): ChatMessageType => ({
  id: '1',
  role: 'assistant',
  content: `Namaste! I am Legal Nexus AI, your friendly assistant. I can help you with:

• **Indian Law** - IPC, CrPC, CPC, Evidence Act, and more
• **Legal Procedures** - Court filings, bail, appeals, timelines
• **Helplines** - Supreme Court, Police, Women's helpline, Legal aid
• **General Questions** - Health tips, everyday queries, information

Feel free to ask me anything - from legal loopholes to headache remedies! 😊

How can I assist you today?`,
  timestamp: new Date(),
});

export function AIAssistantPage() {
  const location = useLocation();
  const prefillQuery = (location.state as { prefillQuery?: string })?.prefillQuery;

  const [messages, setMessages] = useState<ChatMessageType[]>([getWelcomeMessage()]);
  const [inputValue, setInputValue] = useState(prefillQuery || '');
  const [isTyping, setIsTyping] = useState(false);
  const [selectedCase, setSelectedCase] = useState<string>('none');
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);
  const [showUpgradePrompt, setShowUpgradePrompt] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Subscription hooks
  const { canSendAIChat, getLimits, getCurrentTier } = useCanPerformAction();
  const currentTier = getCurrentTier();
  const limits = getLimits();
  const canChat = canSendAIChat();

  // Data hooks
  const { data: cases = [] } = useCases();
  const { data: conversations = [] } = useConversations();
  const { data: conversationMessages } = useConversation(currentConversationId);
  const createConversation = useCreateConversation();
  const saveMessage = useSaveMessage();
  const deleteConversation = useDeleteConversation();

  const updateTitle = useUpdateConversationTitle();
  const trackUsage = useTrackAIChatUsage();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Handle prefill from Legal Reference page
  useEffect(() => {
    if (prefillQuery && !isTyping) {
      // Clear the state so it doesn't re-trigger
      window.history.replaceState({}, document.title);
    }
  }, [prefillQuery]);

  // Load conversation messages when selected
  useEffect(() => {
    if (conversationMessages && conversationMessages.length > 0) {
      const loadedMessages: ChatMessageType[] = conversationMessages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        timestamp: new Date(m.created_at),
      }));
      setMessages([getWelcomeMessage(), ...loadedMessages]);

      // Set suggested questions from the last assistant message
      const lastAssistantMsg = [...conversationMessages].reverse().find(m => m.role === 'assistant');
      if (lastAssistantMsg?.suggested_questions) {
        setSuggestedQuestions(lastAssistantMsg.suggested_questions);
      }
    }
  }, [conversationMessages]);

  const generateSuggestedQuestions = (userQuery: string, response: string): string[] => {
    // Simple heuristic-based suggestions based on context
    const suggestions: string[] = [];
    const lowerQuery = userQuery.toLowerCase();
    const lowerResponse = response.toLowerCase();

    if (lowerQuery.includes('section') || lowerQuery.includes('ipc') || lowerQuery.includes('crpc')) {
      suggestions.push('What are the exceptions to this section?');
      suggestions.push('Show me related case laws for this section');
      suggestions.push('What is the punishment if convicted?');
    } else if (lowerQuery.includes('bail')) {
      suggestions.push('What documents are needed for bail application?');
      suggestions.push('How long does the bail process take?');
      suggestions.push('Can bail be cancelled? Under what circumstances?');
    } else if (lowerQuery.includes('divorce') || lowerQuery.includes('marriage')) {
      suggestions.push('What is the procedure for mutual consent divorce?');
      suggestions.push('How is alimony determined?');
      suggestions.push('What about child custody rights?');
    } else if (lowerQuery.includes('fir') || lowerQuery.includes('complaint')) {
      suggestions.push('Can FIR be filed online?');
      suggestions.push('What if police refuses to register FIR?');
      suggestions.push('How to quash an FIR?');
    } else {
      suggestions.push('Can you explain this in simpler terms?');
      suggestions.push('What are the practical implications?');
      suggestions.push('Are there any recent amendments to this?');
    }

    return suggestions.slice(0, 3);
  };

  const handleSend = async () => {
    if (!inputValue.trim() || isTyping) return;

    // Check subscription limit before sending
    if (!canChat) {
      setShowUpgradePrompt(true);
      return;
    }

    const userMessage: ChatMessageType = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue,
      timestamp: new Date(),
      caseContext: selectedCase !== 'none' ? selectedCase : undefined,
    };

    setMessages((prev) => [...prev, userMessage]);
    const userInput = inputValue;
    setInputValue('');
    setIsTyping(true);
    setSuggestedQuestions([]);

    // Create conversation if not exists
    let convId = currentConversationId;
    if (!convId) {
      try {
        const newConv = await createConversation.mutateAsync({
          title: userInput.slice(0, 50) + (userInput.length > 50 ? '...' : ''),
          caseId: selectedCase !== 'none' ? selectedCase : undefined,
        });
        convId = newConv.id;
        setCurrentConversationId(convId);
      } catch (e) {
        console.error('Failed to create conversation:', e);
      }
    }

    // Save user message
    if (convId) {
      saveMessage.mutate({
        conversationId: convId,
        role: 'user',
        content: userInput,
      });
    }

    const caseData = selectedCase !== 'none' ? cases.find(c => c.id === selectedCase) : undefined;

    const messageHistory: Message[] = messages
      .slice(-10)
      .filter(m => m.role === 'user' || m.role === 'assistant')
      .map(m => ({ role: m.role as 'user' | 'assistant', content: m.content || '' }));

    messageHistory.push({ role: 'user', content: userInput });

    let assistantContent = '';

    await streamChat({
      messages: messageHistory,
      caseContext: caseData ? {
        caseNumber: caseData.caseNumber,
        title: caseData.title,
        caseType: caseData.caseType,
        court: caseData.court,
        clientName: caseData.clientName,
        status: caseData.status,
      } : undefined,
      onDelta: (chunk) => {
        assistantContent += chunk;
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last?.role === 'assistant' && last.id.startsWith('stream-')) {
            return prev.map((m, i) =>
              i === prev.length - 1 ? { ...m, content: assistantContent } : m
            );
          }
          return [
            ...prev,
            {
              id: `stream-${Date.now()}`,
              role: 'assistant' as const,
              content: assistantContent,
              timestamp: new Date(),
            },
          ];
        });
      },
      onDone: () => {
        setIsTyping(false);

        // Generate suggested questions
        const suggestions = generateSuggestedQuestions(userInput, assistantContent);
        setSuggestedQuestions(suggestions);

        // Finalize the message ID and save
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last?.id.startsWith('stream-')) {
            return prev.map((m, i) =>
              i === prev.length - 1 ? { ...m, id: Date.now().toString() } : m
            );
          }
          return prev;
        });

        // Save assistant message
        if (convId) {
          saveMessage.mutate({
            conversationId: convId,
            role: 'assistant',
            content: assistantContent,
            suggestedQuestions: suggestions,
          });
        }

        // Track usage
        trackUsage.mutate({
          query: userInput,
          response: assistantContent,
        });
      },
      onError: (error) => {
        console.error('AI chat error:', error);
        setIsTyping(false);
        toast.error(error || 'Failed to get AI response');

        setMessages((prev) => [
          ...prev,
          {
            id: Date.now().toString(),
            role: 'assistant',
            content: `I apologize, but I encountered an error: ${error}\n\nPlease try again. If the issue persists, try rephrasing your question.`,
            timestamp: new Date(),
          },
        ]);
      },
    });
  };

  const handleSampleQuestion = (question: string) => {
    setInputValue(question);
  };

  const handleQuickAction = (prompt: string) => {
    setInputValue(prompt + ' ');
  };

  const handleNewChat = () => {
    setCurrentConversationId(null);
    setMessages([getWelcomeMessage()]);
    setSelectedCase('none');
    setSuggestedQuestions([]);
    setShowHistory(false);
  };

  const handleLoadConversation = (convId: string) => {
    setCurrentConversationId(convId);
    setShowHistory(false);
  };

  const handleDeleteConversation = (convId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteConversation.mutate(convId);
    if (convId === currentConversationId) {
      handleNewChat();
    }
  };

  const handleClearChat = () => {
    if (currentConversationId) {
      deleteConversation.mutate(currentConversationId);
    }
    handleNewChat();
    toast.success('Chat cleared');
  };

  return (
    <>
      {/* Upgrade Prompt Dialog */}
      <UpgradePrompt
        open={showUpgradePrompt}
        onOpenChange={setShowUpgradePrompt}
        feature="ai_chat"
        currentTier={currentTier}
      />

      <div className="h-[calc(100vh-3rem)] flex">
        {/* Chat Area */}
        <div className="flex-1 flex flex-col">
          <Card className="flex-1 flex flex-col overflow-hidden">
            <CardHeader className="border-b border-border flex-shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-accent/10">
                    <Scale className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <CardTitle className="font-display">Legal Nexus AI Assistant</CardTitle>
                    <p className="text-sm text-muted-foreground">
                      Powered by Indian Legal Knowledge Base
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Select value={selectedCase} onValueChange={setSelectedCase}>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Link to case..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No case context</SelectItem>
                      {cases.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.caseNumber}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Sheet open={showHistory} onOpenChange={setShowHistory}>
                    <SheetTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <History className="w-4 h-4" />
                      </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="w-80">
                      <SheetHeader>
                        <SheetTitle className="flex items-center gap-2">
                          <History className="w-4 h-4" />
                          Chat History
                        </SheetTitle>
                      </SheetHeader>
                      <div className="mt-4 space-y-2">
                        <Button
                          variant="outline"
                          className="w-full justify-start"
                          onClick={handleNewChat}
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          New Conversation
                        </Button>
                        <ScrollArea className="h-[calc(100vh-12rem)]">
                          <div className="space-y-2 pr-4">
                            {conversations.map((conv) => (
                              <div
                                key={conv.id}
                                className={cn(
                                  'p-3 rounded-lg cursor-pointer transition-colors group',
                                  currentConversationId === conv.id
                                    ? 'bg-primary/10 border border-primary/30'
                                    : 'hover:bg-muted'
                                )}
                                onClick={() => handleLoadConversation(conv.id)}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium truncate">
                                      {conv.title || 'Untitled'}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                      {formatDistanceToNow(new Date(conv.updated_at), { addSuffix: true })}
                                    </p>
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                                    onClick={(e) => handleDeleteConversation(conv.id, e)}
                                  >
                                    <Trash2 className="w-3 h-3 text-destructive" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </ScrollArea>
                      </div>
                    </SheetContent>
                  </Sheet>
                  <Button variant="ghost" size="icon" onClick={handleClearChat}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>

            {/* Messages */}
            <ScrollArea className="flex-1 p-4" ref={scrollRef}>
              <div className="space-y-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      'flex gap-3',
                      message.role === 'user' ? 'justify-end' : 'justify-start'
                    )}
                  >
                    {message.role === 'assistant' && (
                      <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center flex-shrink-0">
                        <Bot className="w-4 h-4 text-accent" />
                      </div>
                    )}
                    <div
                      className={cn(
                        'max-w-[80%] rounded-2xl px-4 py-3',
                        message.role === 'user'
                          ? 'bg-primary text-primary-foreground rounded-br-md'
                          : 'bg-muted rounded-bl-md'
                      )}
                    >
                      {message.caseContext && (
                        <Badge variant="outline" className="mb-2 text-xs">
                          Case: {cases.find((c) => c.id === message.caseContext)?.caseNumber}
                        </Badge>
                      )}
                      {message.role === 'assistant' ? (
                        <AIMessageContent content={message.content || ''} />
                      ) : (
                        <div className="text-sm whitespace-pre-wrap">
                          {message.content}
                        </div>
                      )}
                      <p className="text-xs text-muted-foreground mt-2 opacity-70">
                        {format(message.timestamp || new Date(), 'HH:mm')}
                      </p>
                    </div>
                    {message.role === 'user' && (
                      <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                        <User className="w-4 h-4 text-primary-foreground" />
                      </div>
                    )}
                  </div>
                ))}
                {isTyping && messages[messages.length - 1]?.role !== 'assistant' && (
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center">
                      <Bot className="w-4 h-4 text-accent" />
                    </div>
                    <div className="bg-muted rounded-2xl rounded-bl-md px-4 py-3">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Thinking...</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            {/* Suggested Questions */}
            {suggestedQuestions.length > 0 && !isTyping && (
              <div className="border-t border-border px-4 py-3 bg-muted/30">
                <p className="text-xs text-muted-foreground mb-2">Suggested follow-ups:</p>
                <div className="flex flex-wrap gap-2">
                  {suggestedQuestions.map((q, i) => (
                    <Button
                      key={i}
                      variant="outline"
                      size="sm"
                      className="h-auto py-1.5 text-xs"
                      onClick={() => handleSampleQuestion(q)}
                    >
                      <ChevronRight className="w-3 h-3 mr-1" />
                      {q}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {/* Input */}
            <div className="border-t border-border p-4 flex-shrink-0">
              <div className="flex gap-2">
                <Input
                  placeholder="Ask about Indian law sections, case procedures, or legal provisions..."
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                  className="flex-1"
                  disabled={isTyping}
                />
                <Button variant="gold" onClick={handleSend} disabled={!inputValue.trim() || isTyping}>
                  {isTyping ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </Button>
              </div>
            </div>
          </Card>
        </div>


      </div>
    </>
  );
}
