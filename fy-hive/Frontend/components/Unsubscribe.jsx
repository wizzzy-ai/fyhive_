import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';

function Unsubscribe() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const unsubscribe = async () => {
      const email = searchParams.get('email');
      if (!email) {
        setStatus('error');
        setMessage('Invalid unsubscribe link. Email parameter is missing.');
        return;
      }

      try {
        const response = await fetch('http://localhost:5000/api/newsletter/unsubscribe', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email }),
        });

        const data = await response.json();

        if (response.ok) {
          setStatus('success');
          setMessage('You have been successfully unsubscribed from our newsletter.');
        } else {
          setStatus('error');
          setMessage(data.error || 'An error occurred while unsubscribing.');
        }
      } catch (error) {
        setStatus('error');
        setMessage('Network error. Please try again later.');
      }
    };

    unsubscribe();
  }, [searchParams]);

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#f5f5f5',
      fontFamily: 'Arial, sans-serif'
    }}>
      <div style={{
        backgroundColor: 'white',
        padding: '2rem',
        borderRadius: '8px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
        textAlign: 'center',
        maxWidth: '500px',
        width: '90%'
      }}>
        <h1 style={{ color: '#FFC83D', marginBottom: '1rem' }}>FyHive Newsletter</h1>

        {status === 'loading' && (
          <div>
            <p>Processing your unsubscribe request...</p>
          </div>
        )}

        {status === 'success' && (
          <div>
            <h2 style={{ color: '#28a745', marginBottom: '1rem' }}>Unsubscribed Successfully</h2>
            <p style={{ color: '#666', marginBottom: '1rem' }}>{message}</p>
            <p style={{ fontSize: '14px', color: '#999' }}>
              We're sorry to see you go. You can always subscribe again if you change your mind.
            </p>
          </div>
        )}

        {status === 'error' && (
          <div>
            <h2 style={{ color: '#dc3545', marginBottom: '1rem' }}>Unsubscribe Failed</h2>
            <p style={{ color: '#666', marginBottom: '1rem' }}>{message}</p>
            <p style={{ fontSize: '14px', color: '#999' }}>
              If you continue to have issues, please contact our support team.
            </p>
          </div>
        )}

        <a
          href="/"
          style={{
            display: 'inline-block',
            marginTop: '1.5rem',
            padding: '0.5rem 1rem',
            backgroundColor: '#FFC83D',
            color: 'white',
            textDecoration: 'none',
            borderRadius: '4px',
            fontWeight: 'bold'
          }}
        >
          Back to Home
        </a>
      </div>
    </div>
  );
}

export default Unsubscribe;
