import { useEffect } from 'react';

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ToolShed` : 'ToolShed — Neighbour Tool Rental';
  }, [title]);
}
