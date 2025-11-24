// import our api tools
const mysql = require('mysql2/promise');
const express= require('express');
const cors = require('cors');
const db = require('./db');

// create express app, this means to use express framework to build our api, we are assign our app to use the express tool
const app = express();
//these are the middlewares that we are assigning to our app
app.use(cors());
app.use(express.json());


// test to see if it can connect to the database 
db.getConnection()
.then((connection) => {
    console.log("Connected to MySQL database");
    connection.release();
})
.catch((err) => {
    console.error("Database connection failed:", err); 
})



// this sets up the get endpoint for our api
app.get("/", (req, res) => {
    res.json({message: "API is working!"});
});


//imports the products router from another file and uses it for any requests to /products
const productsRouter = require("./routes/products");
//whenever someone uses any route from productsRouter it will automatically add /products in front of the path 
app.use("/products", productsRouter);


// let's set up the server to listen on port 3001 once its set up it will display a message in the console
app.listen(3001,() => {
    console.log("Server is running on port 3001");
})





