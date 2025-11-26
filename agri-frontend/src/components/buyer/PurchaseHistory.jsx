import React, { useEffect, useState } from 'react';
import axios from '../../api/axios';

const PurchaseHistory = () => {
  const [purchases, setPurchases] = useState([]);
  useEffect(() => {
    axios.get('/marketplace/my/purchases')
      .then(res => setPurchases(res.data.purchases || []));
  }, []);

  return (
    <div>
      <h3>My Purchase History</h3>
      <ul>
        {purchases.map(p => (
          <li key={p._id}>
            {p.cropType} - {p.quantity}t at ₹{p.pricePerTon}/Ton
          </li>
        ))}
      </ul>
    </div>
  );
};
export default PurchaseHistory;
