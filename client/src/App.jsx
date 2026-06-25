import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import MainLayout from './components/MainLayout';

function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner"></div>
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={!user ? <Login /> : <Navigate to="/channels/@me" />} />
      <Route path="/register" element={!user ? <Register /> : <Navigate to="/channels/@me" />} />
      <Route path="/channels/*" element={user ? <MainLayout /> : <Navigate to="/login" />} />
      <Route path="*" element={<Navigate to={user ? "/channels/@me" : "/login"} />} />
    </Routes>
  );
}

export default App;
