// import the express framework and create a router

const express = require('express');
const router = express.Router();
//import a file called db.js from the parent dir and go up one folder level and import db.js
// import the database connection pool so it can run queries
const db = require('../db');

//create a function that will convert database rows to product objects
// gets the list of products from the database
// and returns them as JSON
function rowToProduct(row) {
    return {
        id: row.id,
        name: row.name,
        price: row.price,
        description: row.description,
        category: row.category,
        image: row.image ? row.image.toString('base64') : null
    };
}

router.get('/', async (req, res) => {
  try {
    // wait for database to return all products
    const [rows] = await db.query('SELECT * FROM products ORDER BY id');

    // transform (map function) each product (Buffer to base64)
    const products = rows.map(rowToProduct);

    // send back to frontend as JSON
    res.json(products);
  } catch (err) {
    // If something breaks, send error error 500 
    res.status(500).json({ error: 'Failed to retrieve products' });
  }
});

router.get('/:id', async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
        return res.status(400).json({ error: 'Invalid product ID' });
    }
    
    try {
        const [rows] = await db.query('SELECT * FROM products WHERE id = ?', [id]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }
        res.json(rowToProduct(rows[0]));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to retrieve product' });
    }
});
//creates a router post endpoint to add a new product to the database
router.post('/', async (req, res) => {
    //obtains the product details from the request body (the front end)
  const { name, price, description = null, category = null, image = null } = req.body;
  // if name or price is missing return error 400 bad request
  if (!name || price === undefined) {
    return res.status(400).json({ error: 'Missing required fields: name and price' });
  }
  //if the price is not a valid number or less than 0 return error 400 bad request
  const priceNum = parseFloat(price);
  if (Number.isNaN(priceNum) || priceNum < 0) return res.status(400).json({ error: 'Invalid price' });
  //if an image is provided convert the image from base64 to a buffer so it can be stored properly in the database
  const imageBuffer = image ? Buffer.from(image, 'base64') : null;
// if it passes validation try to insert the new product into the database
  try {
    const [result] = await db.query(
        //SQL query to insert a new product into the products table use ? as a placeholder for the values to prevent sql injection attacks
      'INSERT INTO products (name, price, description, category, image) VALUES (?, ?, ?, ?, ?)',
      [name, priceNum, description, category, imageBuffer]
    );
    //after inserting the product assing an id
    const insertedId = result.insertId;
    //retrieve the newly created product from the database to send back to the client so it displays the full product details including the assigned id
    const [rows] = await db.query('SELECT * FROM products WHERE id = ?', [insertedId]);
    res.status(201).json(rowToProduct(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

router.put('/:id', async (req, res) => {
    // get the product id from the url params and ensure its a valid number
  const id = parseInt(req.params.id, 10);
  // if its not a valid number return error 400 bad request
  if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid id' });
  // get the fields that are going to be updated from the front end  
  const { name, price, description, category, image } = req.body;
    // if no fields are provided to update return message error 400 bad request
  if (name === undefined && price === undefined && description === undefined && category === undefined && image === undefined) {
    return res.status(400).json({ error: 'At least one field required to update' });
  }
// arrays to collect the sql updates and their corresponding values so if they update the name and price only those two fields are updated as well with their updated values 
  const updates = [];
  const values = [];
  //check each field and build the sql query only for fields that are provided from the front end
  if (name !== undefined) { updates.push('name = ?'); values.push(name); }
  //if the user sent a price to update validate it by ensuring its a valid number and not less than 0
  // if its invalid return error 400 bad request
  if (price !== undefined) {
    const priceNum = parseFloat(price);
    if (Number.isNaN(priceNum) || priceNum < 0) return res.status(400).json({ error: 'Invalid price' });
    updates.push('price = ?'); values.push(priceNum);
  }
  // if the description, category, or image fields are provided add them to the updates array
  // we use the push function to add them to the end of the array
  if (description !== undefined) { updates.push('description = ?'); values.push(description); }
  if (category !== undefined) { updates.push('category = ?'); values.push(category); }
  if (image !== undefined) {
    const buf = image ? Buffer.from(image, 'base64') : null;
    updates.push('image = ?'); values.push(buf);
  }
  // add the product id to the end of the values array
  values.push(id);
  // update with sql query using the built updates array and values array
  const sql = `UPDATE products SET ${updates.join(', ')} WHERE id = ?`;

  try {
    //execute the sql query and return the updated product
    const [result] = await db.query(sql, values);
    // if no rows were affected return error 404 not found
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Product not found' });
    // if the product was updated successfully retrieve the updated product from the database to send back to the user
    const [rows] = await db.query('SELECT * FROM products WHERE id = ?', [id]);
    // send back the updated product as json to the user
    res.json(rowToProduct(rows[0]));
    // if anything in the try block fails return error 500 internal server error
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update product' });
  }
});
// create a delete endpoint to remove a product from the database
router.delete('/:id', async (req, res) => {
    // get the product id from the url params and ensure its a valid number
  const id = parseInt(req.params.id, 10);
  // if its not a valid number return error 400 bad request
  if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid id' });
  try {
    // execute the delete sql query to remove the product from the database
    const [result] = await db.query('DELETE FROM products WHERE id = ?', [id]);
    // if no rows were affected return error 404 not found
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Product not found' });
   // if the product was deleted successfully return a success message
    res.json({ message: 'Product deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});
//export the router so it can be used in other files such as server.js
module.exports = router;