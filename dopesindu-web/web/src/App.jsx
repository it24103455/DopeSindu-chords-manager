import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Home from './pages/Home.jsx'
import Soon from './pages/Soon.jsx'
import Shell from './components/Shell.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import Auth from './pages/Auth.jsx'
import Pending from './pages/Pending.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Admin from './pages/Admin.jsx'
import Band from './pages/Band.jsx'
import Songs from './pages/Songs.jsx'
import SongDetails from './pages/SongDetails.jsx'
import Setlists from './pages/Setlists.jsx'
import Live from './pages/Live.jsx'
import Audience from './pages/Audience.jsx'
import AIChordGenerator from './pages/AIChordGenerator.jsx'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/live" element={<Soon title="Live lyrics" phase="Phase 7" />} />
          <Route path="/show/:token" element={<Audience />} />
          <Route path="/login" element={<Auth mode="login" />} />
<Route path="/register" element={<Auth mode="register" />} />

          <Route path="/pending" element={<Pending />} />

<Route
  path="/app"
  element={
    <ProtectedRoute>
      <Shell />
    </ProtectedRoute>
  }
>
  <Route index element={<Navigate to="songs" replace />} />
 <Route path="songs" element={<Songs />} />
 <Route path="ai-chords" element={<AIChordGenerator />} />
 <Route path="songs/:id" element={<SongDetails />} />
  <Route path="setlists" element={<Setlists />} />
  <Route path="live" element={<Live />} />
  <Route path="band" element={<Band />} />
  <Route
  path="admin"
  element={
    <ProtectedRoute adminOnly>
      <Admin />
    </ProtectedRoute>
  }
/>
</Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}