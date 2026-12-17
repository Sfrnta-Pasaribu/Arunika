import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import HomePage from './pages/HomePage.jsx'
import MapPage from './pages/MapPage.jsx'
import ZonePage from './pages/ZonePage.jsx'
import MeetupsPage from './pages/MeetupsPage.jsx'
import SessionPage from './pages/SessionPage.jsx'
import ProgressPage from './pages/ProgressPage.jsx'
import AuthPage from './pages/AuthPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="peta" element={<MapPage />} />
        <Route path="zones/:id" element={<ZonePage />} />
        <Route path="meetups" element={<MeetupsPage />} />
        <Route
          path="session"
          element={
            <RequireAuth>
              <SessionPage />
            </RequireAuth>
          }
        />
        <Route
          path="progress"
          element={
            <RequireAuth>
              <ProgressPage />
            </RequireAuth>
          }
        />
        <Route path="login" element={<AuthPage mode="login" />} />
        <Route path="register" element={<AuthPage mode="register" />} />
        <Route path="*" element={<p className="p-8 text-center text-muted">Halaman tidak ditemukan.</p>} />
      </Route>
    </Routes>
  )
}
