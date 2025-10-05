// backend/app.js
const express = require('express');
const mysql = require('mysql2'); // mysql2 kullanıyorsanız
const cors = require('cors'); // Eğer frontend farklı bir porttan geliyorsa CORS gerekecektir

const app = express();
app.use(express.json()); // JSON body'leri parse etmek için
app.use(cors()); // CORS'u etkinleştir

// Ortam değişkenlerini al
const DB_HOST = process.env.MYSQL_HOST || 'localhost'; // Docker ağı içinde 'db' olacak
const DB_USER = process.env.MYSQL_USER || 'user';
const DB_PASSWORD = process.env.MYSQL_PASSWORD || 'password';
const DB_DATABASE = process.env.MYSQL_DATABASE || 'product_db';
const DB_PORT = process.env.MYSQL_PORT || 3306;

let pool; // Bağlantı havuzu değişkenini dışarıda tanımla

// Veritabanı bağlantısını kurmaya çalışan fonksiyon
const connectToDatabase = () => {
  console.log('Veritabanına bağlanmaya çalışılıyor...');
  try {
    pool = mysql.createPool({
      host: DB_HOST,
      user: DB_USER,
      password: DB_PASSWORD,
      database: DB_DATABASE,
      port: DB_PORT,
      waitForConnections: true, // Eğer havuz boşsa bağlantı beklesin
      connectionLimit: 10,
      queueLimit: 0
    });

    pool.getConnection((err, connection) => {
      if (err) {
        console.error('Veritabanı bağlantı hatası:', err.message);
        // Hata durumunda yeniden deneme
        setTimeout(connectToDatabase, 5000); // 5 saniye sonra tekrar dene
        return;
      }
      console.log('Veritabanı bağlantısı başarılı!');
      connection.release(); // Bağlantıyı havuza geri ver
      startServer(); // Bağlantı başarılıysa sunucuyu başlat
    });

  } catch (error) {
    console.error('Veritabanı havuzu oluşturulurken hata:', error.message);
    setTimeout(connectToDatabase, 5000); // Hata durumunda tekrar dene
  }
};

// Sunucuyu başlatan fonksiyon
const startServer = () => {
  app.listen(3000, () => {
    console.log('Backend server 3000 portunda çalışıyor.');
  });
};

// API Endpoint
app.post('/get-product-status', (req, res) => {
  const { barcode } = req.body;

  if (!barcode) {
    return res.status(400).json({ message: 'Barkod bilgisi eksik.' });
  }

  // Veritabanı bağlantısı henüz kurulmadıysa hata döndür
  if (!pool) {
    return res.status(503).json({ message: 'Veritabanı bağlantısı henüz hazır değil.' });
  }

  // Sorguyu yap
  const query = 'SELECT product_name, status, location FROM products WHERE barcode = ?';
  pool.query(query, [barcode], (err, results) => {
    if (err) {
      console.error('Veritabanı sorgu hatası:', err);
      return res.status(500).json({ message: 'Veritabanı sorgulanırken bir hata oluştu.' });
    }

    if (results.length > 0) {
      res.status(200).json(results[0]);
    } else {
      res.status(404).json({ message: 'Ürün bulunamadı.' });
    }
  });
});

// Uygulamayı başlatırken veritabanı bağlantısını başlat
connectToDatabase();