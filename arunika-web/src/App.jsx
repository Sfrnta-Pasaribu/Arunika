import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import UserOnly from './components/UserOnly.jsx'
import HomePage from './pages/HomePage.jsx'
import MapPage from './pages/MapPage.jsx'
import ZonePage from './pages/ZonePage.jsx'
import MeetupsPage from './pages/MeetupsPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import SessionPage from './pages/SessionPage.jsx'
import ProgressPage from './pages/ProgressPage.jsx'
import AuthPage from './pages/AuthPage.jsx'
import AdminPage from './pages/AdminPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route
          index
          element={
            <UserOnly>
              <HomePage />
            </UserOnly>
          }
        />
        <Route path="peta" element={<MapPage />} />
        <Route path="zones/:id" element={<ZonePage />} />
        <Route
          path="meetups"
          element={
            <UserOnly>
              <MeetupsPage />
            </UserOnly>
          }
        />
        <Route
          path="profil/:id"
          element={
            <UserOnly>
              <ProfilePage />
            </UserOnly>
          }
        />
        <Route
          path="session"
          element={
            <RequireAuth>
              <UserOnly>
                <SessionPage />
              </UserOnly>
            </RequireAuth>
          }
        />
        <Route
          path="progress"
          element={
            <RequireAuth>
              <UserOnly>
                <ProgressPage />
              </UserOnly>
            </RequireAuth>
          }
        />
        <Route
          path="admin"
          element={
            <RequireAuth>
              <AdminPage />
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
