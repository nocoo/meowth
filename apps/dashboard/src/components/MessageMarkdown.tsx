import { LayerCard } from '@nocoo/basalt';
import { Code, CodeHighlighted } from '@nocoo/basalt/components/code';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@nocoo/basalt/components/table';
import { memo, type ReactElement } from 'react';
import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ansiToPlainText } from '@/lib/ansi';
import { displayLabel } from '@/lib/labels';
import { cn } from '@/lib/utils';
import './message-markdown.css';

const LANGUAGE_LABELS: Record<string, string> = {
  js: 'JavaScript',
  javascript: 'JavaScript',
  ts: 'TypeScript',
  typescript: 'TypeScript',
  jsx: 'JSX',
  tsx: 'TSX',
  json: 'JSON',
  html: 'HTML',
  css: 'CSS',
  sql: 'SQL',
  sh: 'Shell',
  bash: 'Shell',
  py: 'Python',
  md: 'Markdown',
};

function MarkdownCode({ children }: { children?: React.ReactNode }) {
  const code = children as ReactElement<{ children?: string; className?: string }>;
  const content = String(code.props.children ?? '').replace(/\n$/, '');
  const language = /language-([^\s]+)/.exec(code.props.className ?? '')?.[1] ?? 'text';
  const label = LANGUAGE_LABELS[language] ?? displayLabel(language);

  return (
    <div className="my-4 max-w-full" data-language={language}>
      <CodeHighlighted code={content} title={label} aria-label={`${label} code`} />
    </div>
  );
}

const components: Components = {
  pre: MarkdownCode,
  code: ({ children }) => <Code>{children}</Code>,
  a: ({ href, children }) =>
    href ? (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ) : (
      <span>{children}</span>
    ),
  img: ({ src, alt }) =>
    src ? (
      <a href={src} target="_blank" rel="noopener noreferrer">
        Image: {alt || 'Open image'}
      </a>
    ) : (
      <span>{alt}</span>
    ),
  table: ({ children }) => (
    <LayerCard padding="none" outlined className="my-4">
      <div className="w-full overflow-x-auto">
        <Table density="compact">{children}</Table>
      </div>
    </LayerCard>
  ),
  thead: ({ children }) => <TableHeader>{children}</TableHeader>,
  tbody: ({ children }) => <TableBody>{children}</TableBody>,
  tr: ({ children }) => <TableRow>{children}</TableRow>,
  th: ({ children }) => <TableHead>{children}</TableHead>,
  td: ({ children }) => <TableCell>{children}</TableCell>,
};

const MessageMarkdown = memo(function MessageMarkdown({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  return (
    <div className={cn('chat-markdown min-w-0', className)}>
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {ansiToPlainText(content)}
      </Markdown>
    </div>
  );
});

export default MessageMarkdown;
