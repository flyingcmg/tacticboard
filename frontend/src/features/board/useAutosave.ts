import { useEffect } from 'react';
import { useDocumentStore } from './documentStore';
import { saveLocal } from './persistence';

/** 보드가 바뀌면 0.5초 뒤 브라우저에 자동 저장한다. */
export function useAutosave() {
  useEffect(() => {
    let timer: number | undefined;
    const unsubscribe = useDocumentStore.subscribe((state, prev) => {
      if (state.doc === prev.doc) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => saveLocal(state.doc), 500);
    });
    return () => { unsubscribe(); window.clearTimeout(timer); };
  }, []);
}
