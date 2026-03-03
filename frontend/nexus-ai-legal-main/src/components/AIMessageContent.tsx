import React from 'react';
import ReactMarkdown from 'react-markdown';
import { cn } from '@/lib/utils';

interface AIMessageContentProps {
  content: string;
  className?: string;
}

export function AIMessageContent({ content, className }: AIMessageContentProps) {
  return (
    <div className={cn('ai-message-content', className)}>
      <ReactMarkdown
        components={{
          // Headers - styled like legal document headers
          h1: ({ children }) => (
            <h1 className="text-lg font-bold text-foreground border-b border-border pb-2 mb-3 mt-4 first:mt-0">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-base font-semibold text-foreground mb-2 mt-4 first:mt-0">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-sm font-semibold text-foreground mb-2 mt-3 first:mt-0">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="text-sm font-medium text-foreground mb-1 mt-2 first:mt-0">
              {children}
            </h4>
          ),
          // Paragraphs with proper legal document spacing
          p: ({ children }) => (
            <p className="text-sm leading-relaxed mb-3 last:mb-0 text-foreground/90">
              {children}
            </p>
          ),
          // Strong/Bold text
          strong: ({ children }) => (
            <strong className="font-semibold text-foreground">
              {children}
            </strong>
          ),
          // Emphasis/Italic
          em: ({ children }) => (
            <em className="italic text-foreground/80">
              {children}
            </em>
          ),
          // Unordered lists - legal bullet points
          ul: ({ children }) => (
            <ul className="list-none space-y-2 my-3 pl-0">
              {children}
            </ul>
          ),
          // Ordered lists - numbered like legal clauses
          ol: ({ children }) => (
            <ol className="list-none space-y-2 my-3 pl-0 counter-reset-item">
              {children}
            </ol>
          ),
          // List items with professional styling
          li: ({ children, ...props }) => {
            const parent = (props as any).node?.parentNode?.tagName;
            const isOrdered = parent === 'ol';
            return (
              <li className={cn(
                "relative pl-6 text-sm leading-relaxed",
                "before:absolute before:left-0",
                isOrdered 
                  ? "before:content-[counter(list-item)'.'] before:font-semibold before:text-accent" 
                  : "before:content-['•'] before:text-accent before:font-bold"
              )} style={isOrdered ? { counterIncrement: 'list-item' } : undefined}>
                {children}
              </li>
            );
          },
          // Blockquotes - styled as legal citations or important notes
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-accent/50 pl-4 py-2 my-3 bg-accent/5 rounded-r-lg italic text-sm">
              {children}
            </blockquote>
          ),
          // Code blocks - for section references
          code: ({ children, className }) => {
            const isInline = !className;
            if (isInline) {
              return (
                <code className="px-1.5 py-0.5 rounded bg-muted text-accent font-mono text-xs">
                  {children}
                </code>
              );
            }
            return (
              <code className="block p-3 rounded-lg bg-muted/50 font-mono text-xs overflow-x-auto my-3 border border-border">
                {children}
              </code>
            );
          },
          // Pre blocks (code blocks)
          pre: ({ children }) => (
            <pre className="p-3 rounded-lg bg-muted/50 font-mono text-xs overflow-x-auto my-3 border border-border">
              {children}
            </pre>
          ),
          // Horizontal rules - section dividers
          hr: () => (
            <hr className="my-4 border-t-2 border-border/50" />
          ),
          // Links
          a: ({ href, children }) => (
            <a 
              href={href} 
              className="text-accent hover:text-accent/80 underline underline-offset-2 transition-colors"
              target="_blank"
              rel="noopener noreferrer"
            >
              {children}
            </a>
          ),
          // Tables - for structured legal information
          table: ({ children }) => (
            <div className="overflow-x-auto my-3">
              <table className="w-full text-sm border-collapse border border-border rounded-lg overflow-hidden">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-muted/50">
              {children}
            </thead>
          ),
          tbody: ({ children }) => (
            <tbody>
              {children}
            </tbody>
          ),
          tr: ({ children }) => (
            <tr className="border-b border-border last:border-b-0">
              {children}
            </tr>
          ),
          th: ({ children }) => (
            <th className="px-3 py-2 text-left font-semibold text-foreground border-r border-border last:border-r-0">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-3 py-2 text-foreground/90 border-r border-border last:border-r-0">
              {children}
            </td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
