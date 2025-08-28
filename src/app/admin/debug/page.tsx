'use client';

import { useState } from 'react';

export default function DebugPage() {
  const [result, setResult] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const fixUserCredits = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/fix-user-credits', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email: 'nour@dmosmm.com' })
      });

      const data = await response.json();
      
      if (response.ok) {
        setResult(`Success: ${data.message}`);
      } else {
        setResult(`Error: ${data.error}`);
      }
    } catch (error) {
      setResult(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const checkUserStatus = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/debug/user-status?email=nour@dmosmm.com');
      const data = await response.json();
      
      if (response.ok) {
        setResult(`User Status: ${JSON.stringify(data.data, null, 2)}`);
      } else {
        setResult(`Error: ${data.error}`);
      }
    } catch (error) {
      setResult(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Debug Tools</h1>
      
      <div className="space-y-4">
        <button
          onClick={checkUserStatus}
          disabled={loading}
          className="bg-blue-500 text-white px-4 py-2 rounded disabled:opacity-50"
        >
          {loading ? 'Loading...' : 'Check User Status'}
        </button>
        
        <button
          onClick={fixUserCredits}
          disabled={loading}
          className="bg-red-500 text-white px-4 py-2 rounded disabled:opacity-50 ml-4"
        >
          {loading ? 'Loading...' : 'Fix User Credits (nour@dmosmm.com)'}
        </button>
      </div>
      
      {result && (
        <div className="mt-4 p-4 bg-gray-100 rounded">
          <h2 className="font-bold">Result:</h2>
          <pre className="mt-2 whitespace-pre-wrap">{result}</pre>
        </div>
      )}
    </div>
  );
}
