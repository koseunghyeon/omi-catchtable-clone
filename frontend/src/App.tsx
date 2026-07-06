import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import { Spinner } from './components/States'
import S0Login from './screens/S0Login'
import S1Home from './screens/S1Home'
import S2Search from './screens/S2Search'
import S3Restaurant from './screens/S3Restaurant'
import S4Reserve from './screens/S4Reserve'
import S5Confirm from './screens/S5Confirm'
import S6Done from './screens/S6Done'
import S7MyReservations from './screens/S7MyReservations'
import Profile from './screens/Profile'

// 인증 가드(REQ-CM-02): 비로그인 시 S0로, 로그인 후 원래 위치 복귀
function RequireAuth({ children }: { children: React.ReactElement }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <Spinner full />
  if (!user) {
    const redirect = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?redirect=${redirect}`} replace />
  }
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<S0Login />} />
      <Route path="/" element={<S1Home />} />
      <Route path="/search" element={<S2Search />} />
      <Route path="/restaurant/:id" element={<S3Restaurant />} />
      <Route path="/reserve/:restaurantId" element={<RequireAuth><S4Reserve /></RequireAuth>} />
      <Route path="/reserve/:restaurantId/confirm" element={<RequireAuth><S5Confirm /></RequireAuth>} />
      <Route path="/done" element={<RequireAuth><S6Done /></RequireAuth>} />
      <Route path="/my" element={<RequireAuth><S7MyReservations /></RequireAuth>} />
      <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
