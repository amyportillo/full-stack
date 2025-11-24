const mysql = require('mysql2/promise');

// create the connection pool with our database data
const pool = mysql.createPool({
    host: "localhost",
    user: "root",
    password: "094825",
    database: "productdb"
});
module.exports = pool;