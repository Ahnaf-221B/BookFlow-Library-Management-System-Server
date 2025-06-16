const express = require("express");
const cors = require("cors");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const app = express();
const port = process.env.PORT || 3000;
app.use(cors());
app.use(express.json());
require("dotenv").config();


const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.0kt3v1x.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`

const admin = require("firebase-admin");

const decoded = Buffer.from(process.env.FB_SERVICE_KEY, "base64").toString(
	"utf-8"
);
const serviceAccount = JSON.parse(decoded);



admin.initializeApp({
	credential: admin.credential.cert(serviceAccount),
});

const verifyFirebaseToken = async (req, res, next) => {

	const AuthHeader = req.headers?.authorization;

	if (!AuthHeader || !AuthHeader.startsWith("Bearer ")) {
		return res.status(401).send({ message: "unauthoirzed access" });
	}
	const token = AuthHeader.split(" ")[1];

	try {
		const decoded = await admin.auth().verifyIdToken(token);
		console.log("decoded token ", decoded);
		req.decoded = decoded;
		next();
	} catch (error) {
		return res.status(401).send({ message: "unauthoirzed access" });
	}
	
};

const client = new MongoClient(uri, {
	serverApi: {
		version: ServerApiVersion.v1,
		strict: true,
		deprecationErrors: true,
	},
});

async function run() {
	try {

		// await client.connect();
        const booksCollection = client.db('library-management').collection('books')
		
		app.get("/books",verifyFirebaseToken, async (req, res) => {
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

		app.put("/books/:id", async (req, res) => {
			const id = req.params.id;
			const updatedData = req.body;

			const filter = { _id: new ObjectId(id) };
			const updateDoc = {
				$set: {
					title: updatedData.title,
					author: updatedData.author,
					image: updatedData.image,
					category: updatedData.category,
					rating: parseInt(updatedData.rating),
				},
			};

			const result = await booksCollection.updateOne(filter, updateDoc);

			if (result.modifiedCount > 0) {
				const updatedBook = await booksCollection.findOne(filter);
				res.send(updatedBook);
			} else {
				res.status(404).send({ message: "Book not updated or not found" });
			}
		});

		app.patch("/books/borrow/:id", async (req, res) => {
			const id = req.params.id;
			const { quantity, $push } = req.body;

			if (quantity < 0) {
				return res.status(400).send("Quantity cannot go below 0");
			}

			const result = await booksCollection.updateOne(
				{ _id: new ObjectId(id) },
				{
					$set: { quantity },
					$push: {
						borrowed: $push.borrowed, // Array of borrowed book info
					},
				}
			);

			res.send(result);
		});

		app.patch("/books/return/:id", async (req, res) => {
			const id = req.params.id;
			const { userEmail } = req.body;

			const result = await booksCollection.updateOne(
				{ _id: new ObjectId(id) },
				{
					$inc: { quantity: 1 },
					$pull: {
						borrowed: { userEmail },
					},
				}
			);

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