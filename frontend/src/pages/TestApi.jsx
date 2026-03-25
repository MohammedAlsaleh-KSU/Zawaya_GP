import { useEffect, useState } from "react";
import api from "../api/axios";

function TestApi() {
  const [result, setResult] = useState("Waiting...");

  useEffect(() => {
    api
      .get("/health") // we expect backend might have /api/health (if not, we’ll change it)
      .then((res) => {
        setResult(JSON.stringify(res.data));
      })
      .catch((err) => {
        setResult("Error: " + err.message);
      });
  }, []);

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-semibold">API Test</h1>
      <p className="mt-4 text-sm text-gray-700">{result}</p>
    </div>
  );
}

export default TestApi;
