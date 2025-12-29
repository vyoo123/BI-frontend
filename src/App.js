import React, { useState, useEffect } from 'react';
import Dashboard from './components/pages/Dashboard';
import Login from './components/pages/Login';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userOperations, setUserOperations] = useState([]);
  const [loading, setLoading] = useState(true);

  // Verificar sessão ao carregar
  useEffect(() => {
    const checkSession = async () => {
      const token = localStorage.getItem('token');
      
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch('http://localhost:3001/api/auth/session', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (response.ok) {
          const data = await response.json();
          setIsAuthenticated(true);
          setUserOperations(data.operations);
        } else {
          // Sessão inválida
          localStorage.clear();
        }
      } catch (error) {
        console.error('Erro ao verificar sessão:', error);
        localStorage.clear();
      } finally {
        setLoading(false);
      }
    };

    checkSession();
  }, []);

  const handleLoginSuccess = (data) => {
    setIsAuthenticated(true);
    setUserOperations(data.operations);
  };

  const handleLogout = () => {
    const token = localStorage.getItem('token');
    
    fetch('http://localhost:3001/api/auth/logout', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    localStorage.clear();
    setIsAuthenticated(false);
    setUserOperations([]);
  };

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
      Carregando...
    </div>;
  }

  return (
    <>
      {isAuthenticated ? (
        <Dashboard 
          userOperations={userOperations} 
          onLogout={handleLogout}
        />
      ) : (
        <Login onLoginSuccess={handleLoginSuccess} />
      )}
    </>
  );
}

export default App;