import { BrowserRouter, MemoryRouter, Navigate, Route, Routes } from 'react-router';
import { BoardPage } from '../pages/BoardPage';

const routes = (
  <Routes>
    <Route path="/boards/:boardId" element={<BoardPage />} />
    <Route path="*" element={<Navigate to="/boards/demo" replace />} />
  </Routes>
);

export function App() {
  // 단일 파일 미리보기 빌드(VITE_SINGLE)는 주소를 바꾸지 않는 메모리 라우터를 쓴다.
  if (import.meta.env.VITE_SINGLE) {
    return <MemoryRouter initialEntries={['/boards/demo']}>{routes}</MemoryRouter>;
  }
  return <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>{routes}</BrowserRouter>;
}
