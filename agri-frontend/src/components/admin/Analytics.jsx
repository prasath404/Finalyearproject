import React, { useEffect, useState } from 'react';
import axios from '../../api/axios';

const Analytics = () => {
  const [data, setData] = useState({});
  useEffect(() => {
    axios.get('/marketplace/admin/stats')
      .then(res => setData(res.data));
  }, []);
  return (
    <div>
      <h3>Marketplace Analytics</h3>
      <pre>{JSON.stringify(data, null, 2)}</pre>
    </div>
  );
};
export default Analytics;
