const express = require("express");
const cors = require("cors");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const app = express();
const port = process.env.PORT || 3000;
app.use(cors());
app.use(express.json());
require("dotenv").config();


const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.0kt3v1x.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`




const client = new MongoClient(uri, {
	serverApi: {
		version: ServerApiVersion.v1,
		strict: true,
		deprecationErrors: true,
	},
});

async function run() {
	try {

		await client.connect();
        const booksCollection = client.db('library-management').collection('books')
		
		app.get("/books", async (req, res) => {
			const cursor = booksCollection.find();
			const result = await cursor.toArray();
			res.send(result);
		});

		app.get("/books/:id", async (req, res) => {
			const id = req.params.id;
			const query = { _id: new ObjectId(id) };
			const book = await booksCollection.findOne(query);
			res.send(book);
		});
		app.get("/books/category/:category", async (req, res) => {
			const category = req.params.category;
			const result = await booksCollection.find({ category }).toArray();
			res.send(result);
		});
		
		app.post("/books", async (req, res) => {
			const newBook = req.body;
			console.log(newBook);
			const result = await booksCollection.insertOne(newBook);
			res.send(result);
		});

		
	
		await client.db("admin").command({ ping: 1 });
		console.log(
			"Pinged your deployment. You successfully connected to MongoDB!"
		);
	} finally {
		
		// await client.close();
	}
}

run().catch(console.dir);


app.get("/", (req, res) => {
	res.send("library Server is running");
});

app.listen(port, () => {
	console.log(`library Server is running on ${port}`);
});