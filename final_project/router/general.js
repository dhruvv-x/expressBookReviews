const express = require("express");
const axios = require("axios");
let books = require("./booksdb.js");
let users = require("./auth_users.js").users;
const public_users = express.Router();

public_users.post("/register", (req, res) => {
  const { username, password } = req.body;
  if (!username || !password)
    return res.status(400).json({ message: "Username and password required" });
  if (users.some((u) => u.username === username))
    return res.status(409).json({ message: "User already exists" });
  users.push({ username, password });
  res.json({ message: "User successfully registered. Now you can login" });
});

public_users.get("/", (req, res) => res.json(books));

public_users.get("/isbn/:isbn", (req, res) => {
  const book = books[req.params.isbn];
  book ? res.json(book) : res.status(404).json({ message: "Book not found" });
});

const findBy = (key, value) =>
  Object.entries(books)
    .filter(([, b]) => b[key].toLowerCase() === value.toLowerCase())
    .map(([isbn, b]) => ({ isbn, ...b }));

public_users.get("/author/:author", (req, res) =>
  sendBooks(res, findBy("author", req.params.author)),
);
public_users.get("/title/:title", (req, res) =>
  sendBooks(res, findBy("title", req.params.title)),
);

public_users.get("/review/:isbn", (req, res) => {
  const book = books[req.params.isbn];
  book
    ? res.json(book.reviews)
    : res.status(404).json({ message: "Book not found" });
});

// Book retrieval using Axios with async/await
const BASE = "http://localhost:5000";
const fetchData = async (path) => {
  try {
    return (await axios.get(BASE + path)).data;
  } catch (err) {
    console.error(err.message);
    throw err;
  }
};
const getAllBooks = () => fetchData("/");
const getByISBN = (isbn) => fetchData(`/isbn/${encodeURIComponent(isbn)}`);
const getByAuthor = (author) =>
  fetchData(`/author/${encodeURIComponent(author)}`);
const getByTitle = (title) => fetchData(`/title/${encodeURIComponent(title)}`);

const handle = (fn) => async (req, res) => {
  try {
    res.json(await fn(req.params.value));
  } catch (err) {
    res.status(err.response?.status || 500).json({ message: err.message });
  }
};

public_users.get("/async/books", handle(getAllBooks));
public_users.get("/async/isbn/:value", handle(getByISBN));
public_users.get("/async/author/:value", handle(getByAuthor));
public_users.get("/async/title/:value", handle(getByTitle));

function sendBooks(res, list) { return list.length ? res.json(list) : res.status(404).json({ message: 'Book not found' }); }

module.exports.general = public_users;

