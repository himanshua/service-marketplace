"use client";
import { useState } from 'react';
import * as XLSX from 'xlsx';

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default function MicroBatchEnricher() {
  const [password, setPassword] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [mode, setMode] = useState('single'); // 'single' or 'batch'

  // Single User State
  const [singleUser, setSingleUser] = useState({ name: '', location: '', birthDay: '' });
  const [singleResult, setSingleResult] = useState(null);
  const [isProcessingSingle, setIsProcessingSingle] = useState(false);

  // Batch State
  const [batchUsers, setBatchUsers] = useState([]);
  const [batchResults, setBatchResults] = useState([]);
  const [isProcessingBatch, setIsProcessingBatch] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleLogin = (e) => {
    e.preventDefault();
    if (password === '336633') setIsAuthenticated(true);
    else alert('Incorrect password');
  };

  // --- SINGLE USER LOGIC ---
  const handleSingleLookup = async (e) => {
    e.preventDefault();
    setIsProcessingSingle(true);
    setSingleResult(null);

    try {
      const response = await fetch('/api/enrich', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: password },
        body: JSON.stringify({
          customer_id: 'manual-lookup',
          customer_name: singleUser.name,
          customer_birth_place: singleUser.location,
          customer_birth_day: singleUser.birthDay,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setSingleResult(data);
      } else {
        setSingleResult({ error: 'No match found or API error.' });
      }
    } catch (error) {
      setSingleResult({ error: 'Network error.' });
    }
    setIsProcessingSingle(false);
  };

  // --- MINI-BATCH EXCEL LOGIC ---
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const workbook = XLSX.read(event.target.result, { type: 'binary' });
      const sheetName = workbook.SheetNames[0];
      const data = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
      setBatchUsers(data);
      setBatchResults([]);
      setProgress(0);
    };
    reader.readAsBinaryString(file);
  };

  const processBatch = async () => {
    setIsProcessingBatch(true);
    const results = [];

    for (let i = 0; i < batchUsers.length; i++) {
      const user = batchUsers[i];
      try {
        const response = await fetch('/api/enrich', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: password },
          body: JSON.stringify({
            customer_id: user.customer_id,
            customer_name: user.customer_name,
            customer_birth_place: user.birth_place,
            customer_birth_day: user.birth_day,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          results.push({
            ...user,
            // DEMOGRAPHICS
            Match_Name: data.matched_name || 'Not Found',
            Gender: data.gender || 'Not Found',
            Birth_Year: data.birth_year || 'Not Found',
            Location: data.location || 'Not Found',

            // CONTACT INFO
            Primary_Phone: data.primary_phone || 'Not Found',
            All_Phones: data.all_phones || 'Not Found',
            Primary_Email: data.primary_email || 'Not Found',
            Work_Email: data.work_email || 'Not Found',
            All_Personal_Emails: data.all_personal_emails || 'Not Found',

            // PROFESSIONAL
            Job_Title: data.job_title || 'Not Found',
            Company: data.company || 'Not Found',
            Company_Website: data.company_website || 'Not Found',
            Company_Size: data.company_size || 'Not Found',
            Industry: data.industry || 'Not Found',
            Skills: data.skills || 'Not Found',
            Education: data.education || 'Not Found',

            // SOCIALS
            LinkedIn: data.linkedin || 'Not Found',
            Facebook: data.facebook || 'Not Found',
            Instagram: data.instagram || 'Not Found',
            Twitter: data.twitter || 'Not Found',
            GitHub: data.github || 'Not Found',
          });
        } else {
          // NO MATCH SCENARIO
          results.push({
            ...user,
            Match_Name: 'No Match',
            Gender: 'No Match',
            Birth_Year: 'No Match',
            Location: 'No Match',
            Primary_Phone: 'No Match',
            All_Phones: 'No Match',
            Primary_Email: 'No Match',
            Work_Email: 'No Match',
            All_Personal_Emails: 'No Match',
            Job_Title: 'No Match',
            Company: 'No Match',
            Company_Website: 'No Match',
            Company_Size: 'No Match',
            Industry: 'No Match',
            Skills: 'No Match',
            Education: 'No Match',
            LinkedIn: 'No Match',
            Facebook: 'No Match',
            Instagram: 'No Match',
            Twitter: 'No Match',
            GitHub: 'No Match',
          });
        }
      } catch (error) {
        // ERROR SCENARIO
        results.push({
          ...user,
          Match_Name: 'Error',
          Gender: 'Error',
          Birth_Year: 'Error',
          Location: 'Error',
          Primary_Phone: 'Error',
          All_Phones: 'Error',
          Primary_Email: 'Error',
          Work_Email: 'Error',
          All_Personal_Emails: 'Error',
          Job_Title: 'Error',
          Company: 'Error',
          Company_Website: 'Error',
          Company_Size: 'Error',
          Industry: 'Error',
          Skills: 'Error',
          Education: 'Error',
          LinkedIn: 'Error',
          Facebook: 'Error',
          Instagram: 'Error',
          Twitter: 'Error',
          GitHub: 'Error',
        });
      }

      setProgress(i + 1);
      // Mandatory 1-second delay to protect API limits
      await delay(1000);
    }

    setBatchResults(results);
    setIsProcessingBatch(false);
  };

  const downloadResults = () => {
    const worksheet = XLSX.utils.json_to_sheet(batchResults);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Results');
    XLSX.writeFile(workbook, 'Mini_Batch_Results.xlsx');
  };

  // --- UI RENDER ---
  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100">
        <form onSubmit={handleLogin} className="p-8 bg-white rounded shadow-md w-96 text-center">
          <h2 className="text-2xl font-bold mb-4">Admin Hub</h2>
          <input
            type="password"
            placeholder="Enter PIN"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-2 border rounded mb-4 text-center text-xl tracking-widest"
          />
          <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded font-bold hover:bg-blue-700">
            Unlock
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div className="flex space-x-4 border-b pb-2">
        <button
          onClick={() => setMode('single')}
          className={`text-lg font-bold ${mode === 'single' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}
        >
          1. Look Up One User
        </button>
        <button
          onClick={() => setMode('batch')}
          className={`text-lg font-bold ${mode === 'batch' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}
        >
          2. Mini-Batch (Excel)
        </button>
      </div>

      {mode === 'single' ? (
        <form onSubmit={handleSingleLookup} className="border p-4 rounded bg-gray-50 space-y-4">
          <div>
            <label className="block text-sm font-semibold">Full Name</label>
            <input
              type="text"
              required
              value={singleUser.name}
              onChange={(e) => setSingleUser({ ...singleUser, name: e.target.value })}
              className="w-full p-2 border rounded"
              placeholder="e.g. Loran Paul"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold">Location</label>
            <input
              type="text"
              required
              value={singleUser.location}
              onChange={(e) => setSingleUser({ ...singleUser, location: e.target.value })}
              className="w-full p-2 border rounded"
              placeholder="e.g. Detroit, MI"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold">Birth Date (Optional)</label>
            <input
              type="text"
              value={singleUser.birthDay}
              onChange={(e) => setSingleUser({ ...singleUser, birthDay: e.target.value })}
              className="w-full p-2 border rounded"
              placeholder="DD.MM.YYYY"
            />
          </div>
          <button
            type="submit"
            disabled={isProcessingSingle}
            className="px-4 py-2 bg-blue-600 text-white rounded w-full disabled:opacity-50"
          >
            {isProcessingSingle ? 'Searching...' : 'Find Contact Info'}
          </button>

          {singleResult && (
            <div className="mt-4 p-4 bg-white border rounded">
              {singleResult.error ? (
                <p className="text-red-500">{singleResult.error}</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  <li>
                    <strong>WhatsApp / Phone:</strong> {singleResult.phones?.[0] || 'Not found'}
                  </li>
                  <li>
                    <strong>Email:</strong> {singleResult.emails?.[0] || 'Not found'}
                  </li>
                  <li>
                    <strong>LinkedIn:</strong>{' '}
                    {singleResult.linkedin ? (
                      <a href={`https://${singleResult.linkedin}`} target="_blank" rel="noreferrer" className="text-blue-600">
                        {singleResult.linkedin}
                      </a>
                    ) : (
                      'Not found'
                    )}
                  </li>
                  <li>
                    <strong>Instagram:</strong>{' '}
                    {singleResult.instagram ? (
                      <a href={`https://${singleResult.instagram}`} target="_blank" rel="noreferrer" className="text-blue-600">
                        {singleResult.instagram}
                      </a>
                    ) : (
                      'Not found'
                    )}
                  </li>
                </ul>
              )}
            </div>
          )}
        </form>
      ) : (
        <div className="space-y-6">
          <div className="border p-4 rounded bg-gray-50">
            <label className="block mb-2 font-semibold">Upload Mini-Batch (.xlsx)</label>
            <input type="file" accept=".xlsx, .xls, .csv" onChange={handleFileUpload} disabled={isProcessingBatch} />
            {batchUsers.length > 0 && <p className="text-sm mt-2 text-green-600">Loaded {batchUsers.length} rows.</p>}
          </div>

          <button
            onClick={processBatch}
            disabled={batchUsers.length === 0 || isProcessingBatch}
            className="px-4 py-2 bg-blue-600 text-white rounded w-full disabled:opacity-50"
          >
            {isProcessingBatch ? 'Processing Batch...' : `Enrich ${batchUsers.length} Users`}
          </button>

          {isProcessingBatch && (
            <div className="mt-4">
              <div className="w-full bg-gray-200 rounded h-2">
                <div className="bg-blue-600 h-2 rounded" style={{ width: `${(progress / batchUsers.length) * 100}%` }}></div>
              </div>
              <p className="text-sm mt-1 text-gray-600">
                Processed {progress} of {batchUsers.length} users...
              </p>
            </div>
          )}

          {batchResults.length > 0 && !isProcessingBatch && (
            <button onClick={downloadResults} className="px-4 py-2 bg-green-600 text-white rounded w-full">
              Download Enriched Excel
            </button>
          )}
        </div>
      )}
    </div>
  );
}
