
import { auth, db } from "./firebase.js";

import {
    collection,
    addDoc,
    getDocs,
    getDoc,
    setDoc,
    onSnapshot,
    updateDoc,
    deleteDoc,
    doc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";


document.addEventListener("DOMContentLoaded", function () {

    // =================================
    // 1. SCROLL ANIMATIONS
    // =================================

    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver((entries) => {

            entries.forEach((entry) => {

                if (entry.isIntersecting) {
                    entry.target.classList.add("show");
                }

            });

        }, { threshold: 0.1 });


        document.querySelectorAll(
            ".category-card, .section-heading, .about-section"
        ).forEach((element) => observer.observe(element));

    }


    // =================================
    // 2. GLOBAL VARIABLES
    // =================================

    let currentUser = null;

    const favoritesGrid = document.getElementById("favoritesGrid");

    const noFavoritesMessage = document.getElementById(
        "noFavoritesMessage"
    );

    const notesGrid = document.getElementById("notesGrid");

    const notesSection = document.getElementById("notes");

    let notesCards = [];


    // =================================
    // 3. BOOK SEARCH
    // =================================

    const bookSearch = document.getElementById("bookSearch");

    const bookFilters = document.querySelectorAll(
        "#bookFilters .filter-btn"
    );

    let selectedBookCategory = "all";


    function filterBooks() {

        const searchValue = bookSearch
            ? bookSearch.value.toLowerCase().trim()
            : "";

        const bookCards = document.querySelectorAll(
            "#bookGrid .book-card"
        );

        let visibleBooks = 0;


        bookCards.forEach((card) => {

            const title = card.querySelector("h3")?.textContent.toLowerCase() || "";

            const description = card.querySelector("p")?.textContent.toLowerCase() || "";

            const matchesSearch =
                title.includes(searchValue) ||
                description.includes(searchValue);

            const matchesCategory =
                selectedBookCategory === "all" ||
                card.dataset.category === selectedBookCategory;

            card.hidden = !(matchesSearch && matchesCategory);

            if (!card.hidden) visibleBooks++;

        });


        const noBooksMessage = document.getElementById(
            "noBooksMessage"
        );

        if (noBooksMessage) {
            noBooksMessage.hidden = visibleBooks !== 0;
        }

    }


    if (bookSearch) {
        bookSearch.addEventListener("input", filterBooks);
    }


    bookFilters.forEach((button) => {

        button.addEventListener("click", function () {

            bookFilters.forEach((btn) => {
                btn.classList.remove("active");
            });

            this.classList.add("active");

            selectedBookCategory = this.dataset.filter;

            filterBooks();

        });

    });



    // =================================
    // 4. BOOK FAVORITES - FIREBASE SYNC
    // =================================

    let favoriteBooks = [];

    let favoriteBookData = {};

    let favoritesLoaded = false;


    try {

        favoriteBooks = JSON.parse(
            localStorage.getItem("favoriteBooks")
        ) || [];

        favoriteBookData = JSON.parse(
            localStorage.getItem("favoriteBookData")
        ) || {};


        if (!Array.isArray(favoriteBooks)) {
            favoriteBooks = [];
        }

        if (
            !favoriteBookData ||
            typeof favoriteBookData !== "object" ||
            Array.isArray(favoriteBookData)
        ) {
            favoriteBookData = {};
        }

    } catch (error) {

        favoriteBooks = [];
        favoriteBookData = {};

    }


    // SAVE FAVORITES IN LOCAL STORAGE AND FIREBASE

    async function saveFavorites() {

        // Browser backup
        localStorage.setItem(
            "favoriteBooks",
            JSON.stringify(favoriteBooks)
        );

        localStorage.setItem(
            "favoriteBookData",
            JSON.stringify(favoriteBookData)
        );


        // Do not save before Firebase favorites are loaded
        if (!currentUser || !favoritesLoaded) return;


        try {

            const savedBooks = {};

            favoriteBooks.forEach((bookId) => {

                if (favoriteBookData[bookId]) {

                    savedBooks[bookId] = favoriteBookData[bookId];

                }

            });


            await setDoc(
                doc(
                    db,
                    "users",
                    currentUser.uid,
                    "savedData",
                    "bookFavorites"
                ),
                {
                    favoriteBooks: favoriteBooks,
                    favoriteBookData: savedBooks,
                    updatedAt: serverTimestamp()
                }
            );


            console.log("Book favorites saved in Firebase!");

        } catch (error) {

            console.error("Firebase Favorites Error:", error);

        }

    }



    // LOAD FAVORITES FROM FIREBASE

    async function loadBookFavorites(user) {

        favoritesLoaded = false;


        try {

            const favoritesRef = doc(
                db,
                "users",
                user.uid,
                "savedData",
                "bookFavorites"
            );


            const snapshot = await getDoc(favoritesRef);


            if (snapshot.exists()) {

                const cloudData = snapshot.data();

                const cloudBooks = Array.isArray(
                    cloudData.favoriteBooks
                ) ? cloudData.favoriteBooks : [];

                const cloudBookData =
                    cloudData.favoriteBookData || {};


                // Firebase data is the main source
                favoriteBooks = cloudBooks;

                favoriteBookData = cloudBookData;


            } else {

                // First login: transfer existing browser favorites
                // to this user's Firebase account

                console.log(
                    "No Firebase favorites found. Transferring local favorites..."
                );

            }


            favoritesLoaded = true;


            // Save merged/loaded data
            await saveFavorites();


            displayFavorites();


            console.log("Book favorites loaded successfully!");

        } catch (error) {

            console.error("Loading Favorites Error:", error);

            favoritesLoaded = false;

        }

    }



    // CREATE FAVORITE BOOK CARD

    function createFavoriteBookCard(book) {

        const card = document.createElement("div");

        card.className = "smart-result-card favorite-book-card";

        const bookId = book.bookId || book.id;

        card.dataset.bookId = bookId;


        if (book.cover) {

            const image = document.createElement("img");

            image.src = book.cover;

            image.alt = book.title + " cover";

            image.loading = "lazy";

            image.style.width = "130px";
            image.style.height = "180px";
            image.style.objectFit = "cover";
            image.style.borderRadius = "8px";
            image.style.marginBottom = "12px";

            card.appendChild(image);

        }


        const title = document.createElement("h3");

        title.textContent = "📚 " + (book.title || "Unknown Book");


        const author = document.createElement("p");

        author.textContent =
            "Author: " + (book.author || "Unknown");


        const year = document.createElement("p");

        year.textContent =
            "Published: " + (book.year || "Not available");


        const link = document.createElement("a");

        link.href = book.link || "#";

        link.target = "_blank";

        link.rel = "noopener noreferrer";

        link.textContent = "📖 Read Book";


        const button = document.createElement("button");

        button.type = "button";

        button.className = "favorite-btn";

        button.dataset.bookId = bookId;

        button.textContent = "★ Remove from Favorites";


        card.appendChild(title);
        card.appendChild(author);
        card.appendChild(year);
        card.appendChild(link);
        card.appendChild(button);


        return card;

    }



    // UPDATE FAVORITE BUTTONS

    function updateFavoriteButtons() {

        document.querySelectorAll(
            ".favorite-btn:not(.note-favorite-btn)"
        ).forEach((button) => {

            const bookId = button.dataset.bookId;

            if (!bookId) return;

            const isFavorite = favoriteBooks.includes(bookId);

            button.textContent = isFavorite
                ? "★ Remove from Favorites"
                : "☆ Add to Favorites";

            button.classList.toggle(
                "favorited",
                isFavorite
            );

        });

    }



    // DISPLAY FAVORITES

    function displayFavorites() {

        if (!favoritesGrid) return;

        favoritesGrid.innerHTML = "";


        favoriteBooks.forEach((bookId) => {

            // OLD LOCAL BOOKS

            const originalCard = document.querySelector(
                `#bookGrid .book-card[data-book-id="${CSS.escape(bookId)}"]`
            );


            if (originalCard) {

                const favoriteCard = originalCard.cloneNode(true);

                favoriteCard.hidden = false;

                favoritesGrid.appendChild(favoriteCard);

                return;

            }


            // WORLDWIDE OPEN LIBRARY BOOKS

            const savedBook = favoriteBookData[bookId];

            if (savedBook) {

                const favoriteCard = createFavoriteBookCard(
                    savedBook
                );

                favoritesGrid.appendChild(favoriteCard);

            }

        });


        if (noFavoritesMessage) {

            noFavoritesMessage.hidden =
                favoritesGrid.children.length !== 0;

        }


        updateFavoriteButtons();

    }



    // ADD OR REMOVE BOOK FAVORITES

    document.addEventListener("click", async function (event) {

        const button = event.target.closest(
            ".favorite-btn:not(.note-favorite-btn)"
        );

        if (!button) return;


        const bookId = button.dataset.bookId;

        if (!bookId) return;


        if (favoriteBooks.includes(bookId)) {

            favoriteBooks = favoriteBooks.filter(
                (id) => id !== bookId
            );

        } else {

            favoriteBooks.push(bookId);

        }


        saveFavorites();

        displayFavorites();

    });



    // =================================
    // 5. WORLDWIDE BOOK SEARCH
    // =================================

    const smartSearchInput = document.getElementById(
        "smartSearchInput"
    );

    const smartSearchBtn = document.getElementById(
        "smartSearchBtn"
    );

    const smartSearchResults = document.getElementById(
        "smartSearchResults"
    );


    function matchesSearch(card, searchValue) {

        const text = card.textContent.toLowerCase();

        return text.includes(searchValue);

    }


    async function performSmartSearch() {

        if (!smartSearchInput || !smartSearchResults) return;


        const searchValue = smartSearchInput.value
            .toLowerCase()
            .trim()
            .replace(/[-_]+/g, " ");


        smartSearchResults.innerHTML = "";


        if (!searchValue) {

            smartSearchResults.textContent =
                "Please enter a book name or topic.";

            return;

        }


        const loading = document.createElement("p");

        loading.textContent = "Searching worldwide books...";

        smartSearchResults.appendChild(loading);


        let foundResults = 0;


        // OPEN LIBRARY SEARCH

        try {

            const response = await fetch(
                `https://openlibrary.org/search.json?q=${encodeURIComponent(searchValue)}&limit=30`
            );


            if (!response.ok) {
                throw new Error("Book search failed");
            }


            const data = await response.json();

            smartSearchResults.innerHTML = "";


            const heading = document.createElement("h3");

            heading.textContent =
                "🌍 Books From Around the World";

            smartSearchResults.appendChild(heading);


            const publicBooks = (data.docs || []).filter(
                (book) => book.ebook_access === "public"
            );


            if (publicBooks.length === 0) {

                const message = document.createElement("p");

                message.textContent =
                    "No free public books found. Try another search.";

                smartSearchResults.appendChild(message);

            }


            publicBooks.forEach((book) => {

                const bookId = "openlibrary:" + book.key;


                const card = document.createElement("div");

                card.className = "smart-result-card";

                card.dataset.bookId = bookId;


                // COVER

                let coverURL = "";

                if (book.cover_i) {

                    coverURL =
                        `https://covers.openlibrary.org/b/id/${book.cover_i}-M.jpg`;

                    const cover = document.createElement("img");

                    cover.src = coverURL;

                    cover.alt = (book.title || "Book") + " cover";

                    cover.loading = "lazy";

                    cover.style.width = "130px";
                    cover.style.height = "180px";
                    cover.style.objectFit = "cover";
                    cover.style.borderRadius = "8px";
                    cover.style.marginBottom = "12px";

                    card.appendChild(cover);

                }


                // TITLE

                const title = document.createElement("h3");

                title.textContent =
                    "📚 " + (book.title || "Unknown Title");


                // AUTHOR

                const authorName =
                    book.author_name?.[0] || "Unknown";


                const author = document.createElement("p");

                author.textContent = "Author: " + authorName;


                // YEAR

                const yearValue =
                    book.first_publish_year || "Not available";


                const year = document.createElement("p");

                year.textContent =
                    "Published: " + yearValue;


                const availability = document.createElement("p");

                availability.textContent =
                    "Availability: Free online access";


                // READ LINK

                const link = document.createElement("a");

                link.href = "https://openlibrary.org" + book.key;

                link.target = "_blank";

                link.rel = "noopener noreferrer";

                link.textContent = "📖 Read / View Book";


                // FAVORITE BUTTON

                const favoriteButton = document.createElement("button");

                favoriteButton.type = "button";

                favoriteButton.className = "favorite-btn";

                favoriteButton.dataset.bookId = bookId;


                // SAVE BOOK DETAILS IN MEMORY

                favoriteBookData[bookId] = {

                    bookId: bookId,

                    title: book.title || "Unknown Title",

                    author: authorName,

                    year: yearValue,

                    cover: coverURL,

                    link: "https://openlibrary.org" + book.key

                };


                favoriteButton.textContent =
                    favoriteBooks.includes(bookId)
                        ? "★ Remove from Favorites"
                        : "☆ Add to Favorites";


                card.appendChild(title);

                card.appendChild(author);

                card.appendChild(year);

                card.appendChild(availability);

                card.appendChild(link);

                card.appendChild(favoriteButton);


                smartSearchResults.appendChild(card);

                foundResults++;

            });


            saveFavorites();

            updateFavoriteButtons();


        } catch (error) {

            console.error("Open Library Error:", error);

            smartSearchResults.innerHTML = "";

            const errorMessage = document.createElement("p");

            errorMessage.textContent =
                "Unable to load books right now. Please try again.";

            smartSearchResults.appendChild(errorMessage);

        }



        // LOCAL BOOK SEARCH

        document.querySelectorAll(
            "#bookGrid .book-card"
        ).forEach((card) => {

            if (!matchesSearch(card, searchValue)) return;


            const result = document.createElement("div");

            result.className = "smart-result-card";


            const title = document.createElement("h3");

            title.textContent =
                "📚 " + (card.querySelector("h3")?.textContent || "Book");


            const description = document.createElement("p");

            description.textContent =
                card.querySelector("p")?.textContent || "";


            result.appendChild(title);

            result.appendChild(description);


            smartSearchResults.appendChild(result);

            foundResults++;

        });



        // LOCAL NOTES SEARCH

        document.querySelectorAll(
            "#notesGrid .note-card"
        ).forEach((card) => {

            if (!matchesSearch(card, searchValue)) return;


            const result = document.createElement("div");

            result.className = "smart-result-card";


            const title = document.createElement("h3");

            title.textContent =
                "📝 " + (card.querySelector("h3")?.textContent || "Note");


            const description = document.createElement("p");

            description.textContent =
                card.querySelector("p")?.textContent || "";


            result.appendChild(title);

            result.appendChild(description);


            const pdfLink = card.querySelector("a[href]");

            if (pdfLink) {

                const link = document.createElement("a");

                link.href = pdfLink.href;

                link.target = "_blank";

                link.rel = "noopener noreferrer";

                link.textContent = "📄 Open Note";

                result.appendChild(link);

            }


            smartSearchResults.appendChild(result);

            foundResults++;

        });



        // FREE LEARNING RESOURCES

        const resourcesHeading = document.createElement("h3");

        resourcesHeading.textContent =
            "🌐 Free Learning Resources";

        smartSearchResults.appendChild(resourcesHeading);


        const resources = [

            {
                name: "MDN Web Docs",
                description: "Free tutorials for HTML, CSS and JavaScript.",
                url: "https://developer.mozilla.org/en-US/search?q="
            },

            {
                name: "Khan Academy",
                description: "Free lessons on educational subjects.",
                url: "https://www.khanacademy.org/search?page_search_query="
            },

            {
                name: "OpenStax",
                description: "Free educational textbooks.",
                url: "https://openstax.org/search?query="
            }

        ];


        resources.forEach((resource) => {

            const card = document.createElement("div");

            card.className = "smart-result-card";


            const title = document.createElement("h3");

            title.textContent = resource.name;


            const description = document.createElement("p");

            description.textContent = resource.description;


            const link = document.createElement("a");

            link.href =
                resource.url + encodeURIComponent(searchValue);

            link.target = "_blank";

            link.rel = "noopener noreferrer";

            link.textContent = "Explore Free Resources";


            card.appendChild(title);

            card.appendChild(description);

            card.appendChild(link);


            smartSearchResults.appendChild(card);

        });


        if (foundResults === 0) {

            const message = document.createElement("p");

            message.textContent =
                "No matching books or notes found. Explore free resources below!";

            smartSearchResults.prepend(message);

        }

    }


    if (smartSearchBtn) {

        smartSearchBtn.addEventListener(
            "click",
            performSmartSearch
        );

    }


    if (smartSearchInput) {

        smartSearchInput.addEventListener(
            "keydown",
            function (event) {

                if (event.key === "Enter") {
                    performSmartSearch();
                }

            }
        );

    }



    // =================================
     // =================================
    // 6. NOTES CATEGORY FILTER + SEARCH
    // =================================

    const notesFilters = document.querySelectorAll(
        "#notesFilters .filter-btn"
    );

    const noteSearch = document.getElementById("noteSearch");

    let activeNotesCategory = "all";
    let activeWebTopic = "";

    // Create HTML, CSS and JavaScript topic cards

    const webTopicsContainer = document.createElement("div");

    webTopicsContainer.id = "webDevelopmentTopics";
    webTopicsContainer.className = "web-topic-grid";
    webTopicsContainer.hidden = true;

    const webTopics = [
        {
            name: "HTML",
            subject: "html",
            icon: "🌐",
            description: "Learn the structure of web pages."
        },
        {
            name: "CSS",
            subject: "css",
            icon: "🎨",
            description: "Learn website styling and design."
        },
        {
            name: "JavaScript",
            subject: "javascript",
            icon: "⚡",
            description: "Learn website functionality."
        }
    ];

    webTopicsContainer.innerHTML = webTopics.map(topic => `
        <div class="web-topic-card" data-topic="${topic.subject}">
            <div class="topic-icon">${topic.icon}</div>
            <h3>${topic.name}</h3>
            <p>${topic.description}</p>
        </div>
    `).join("");


    // Back button

    const webBackButton = document.createElement("button");

    webBackButton.type = "button";
    webBackButton.className = "web-back-button";
    webBackButton.textContent = "← Back to Topics";
    webBackButton.hidden = true;


    if (notesGrid) {
        notesGrid.before(webTopicsContainer);
        webTopicsContainer.before(webBackButton);
    }


    // FILTER NOTES FUNCTION

    function filterNotes() {

        if (!notesGrid) return;

        notesCards = Array.from(
            notesGrid.querySelectorAll(".note-card")
        );

        let visibleNotes = 0;

        const searchText = noteSearch
            ? noteSearch.value.toLowerCase().trim()
            : "";

        const showingWebTopics =
            activeNotesCategory === "web-development" &&
            activeWebTopic === "";

        webTopicsContainer.hidden = !showingWebTopics;

        webBackButton.hidden = !(
            activeNotesCategory === "web-development" &&
            activeWebTopic !== ""
        );

        notesCards.forEach((card) => {

            const title =
                card.querySelector("h3")?.textContent.toLowerCase() || "";

            const description =
                card.querySelector("p")?.textContent.toLowerCase() || "";

            const category = card.dataset.category || "";

            const subject = card.dataset.subject || "";

            let matchesCategory =
                activeNotesCategory === "all" ||
                category === activeNotesCategory;

            if (showingWebTopics) {
                matchesCategory = false;
            }

            if (
                activeNotesCategory === "web-development" &&
                activeWebTopic !== ""
            ) {
                matchesCategory =
                    category === "web-development" &&
                    subject === activeWebTopic;
            }

            const matchesSearch =
                title.includes(searchText) ||
                description.includes(searchText) ||
                category.includes(searchText) ||
                subject.includes(searchText);

            card.hidden = !(
                matchesCategory && matchesSearch
            );

            if (!card.hidden) {
                visibleNotes++;
            }

        });

        const noNotesMessage = document.getElementById(
            "noNotesMessage"
        );

        if (noNotesMessage) {
            noNotesMessage.hidden =
                showingWebTopics || visibleNotes !== 0;
        }

    }


    // HTML, CSS, JavaScript card click

    webTopicsContainer.addEventListener("click", function(event) {

        const topicCard = event.target.closest(".web-topic-card");

        if (!topicCard) return;

        activeWebTopic = topicCard.dataset.topic;

        webTopicsContainer.hidden = true;

        webBackButton.hidden = false;

        filterNotes();

    });


    // Back to topics

    webBackButton.addEventListener("click", function() {

        activeWebTopic = "";

        webTopicsContainer.hidden = false;

        webBackButton.hidden = true;

        filterNotes();

    });


    // Notes category buttons

    notesFilters.forEach((button) => {

        button.addEventListener("click", function() {

            notesFilters.forEach((btn) => {
                btn.classList.remove("active");
            });

            this.classList.add("active");

            activeNotesCategory = this.dataset.filter;

            activeWebTopic = "";

            filterNotes();

        });

    });


    // Notes search

    if (noteSearch) {
        noteSearch.addEventListener("input", filterNotes);
    }


    // =================================
    // 7. CATEGORY JUMP LINKS
    // =================================

    document.querySelectorAll("[data-jump-filter]").forEach((link) => {

        link.addEventListener("click", function () {

            const category = this.dataset.jumpFilter;

            selectedBookCategory = category;


            bookFilters.forEach((button) => {

                button.classList.toggle(
                    "active",
                    button.dataset.filter === category
                );

            });


            filterBooks();

        });

    });


    document.querySelectorAll("[data-jump-notes]").forEach((link) => {

        link.addEventListener("click", function () {

            const category = this.dataset.jumpNotes;

            activeNotesCategory = category;
            activeWebTopic = "";


            notesFilters.forEach((button) => {

                button.classList.toggle(
                    "active",
                    button.dataset.filter === category
                );

            });


            filterNotes();

        });

    });



    // =================================
    // 8. FAVORITE NOTES
    // =================================

    const favoriteNotesSection = document.createElement("section");

    favoriteNotesSection.className = "categories";

    favoriteNotesSection.id = "favoriteNotes";


    favoriteNotesSection.innerHTML = `

        <div class="section-heading">

            <h2>My <span>Favorite Notes ⭐</span></h2>

            <p>Your saved study notes, all in one place.</p>

        </div>

        <div class="category-grid" id="favoriteNotesGrid"></div>

        <p id="noFavoriteNotesMessage" class="no-books-message">

            You haven't added any favorite notes yet.

        </p>

    `;


    if (notesSection) {

        notesSection.after(favoriteNotesSection);

    }


    const favoriteNotesGrid = document.getElementById(
        "favoriteNotesGrid"
    );

    const noFavoriteNotesMessage = document.getElementById(
        "noFavoriteNotesMessage"
    );


    function addNoteFavoriteButton(card) {

        if (card.querySelector(".note-favorite-btn")) return;


        const button = document.createElement("button");

        button.type = "button";

        button.className = "favorite-btn note-favorite-btn";


        const noteLink = card.querySelector("a[href]");


        const noteId = card.dataset.noteId ||
            noteLink?.getAttribute("href") ||
            card.querySelector("h3")?.textContent ||
            "note";


        card.dataset.noteId = noteId;

        button.dataset.noteId = noteId;

        button.textContent = "☆ Add to Favorites";


        card.appendChild(button);

    }


    let favoriteNotes = [];


    try {

        favoriteNotes = JSON.parse(
            localStorage.getItem("favoriteNotes")
        ) || [];


        if (!Array.isArray(favoriteNotes)) {
            favoriteNotes = [];
        }

    } catch (error) {

        favoriteNotes = [];

    }


    function saveFavoriteNotes() {

        localStorage.setItem(
            "favoriteNotes",
            JSON.stringify(favoriteNotes)
        );

    }


    function updateNoteFavoriteButtons() {

        document.querySelectorAll(
            ".note-favorite-btn"
        ).forEach((button) => {

            const noteId = button.dataset.noteId;

            const isFavorite = favoriteNotes.includes(noteId);


            button.textContent = isFavorite
                ? "★ Remove from Favorites"
                : "☆ Add to Favorites";


            button.classList.toggle(
                "favorited",
                isFavorite
            );

        });

    }


    function displayFavoriteNotes() {

        if (!favoriteNotesGrid) return;

        favoriteNotesGrid.innerHTML = "";


        const allNotes = document.querySelectorAll(
            "#notesGrid .note-card"
        );


        favoriteNotes.forEach((noteId) => {

            const originalCard = Array.from(allNotes).find(
                (card) => card.dataset.noteId === noteId
            );


            if (originalCard) {

                const noteCard = originalCard.cloneNode(true);

                noteCard.hidden = false;

                favoriteNotesGrid.appendChild(noteCard);

            }

        });


        if (noFavoriteNotesMessage) {

            noFavoriteNotesMessage.hidden =
                favoriteNotesGrid.children.length !== 0;

        }


        updateNoteFavoriteButtons();

    }


    document.querySelectorAll(
        "#notesGrid .note-card"
    ).forEach(addNoteFavoriteButton);


    document.addEventListener("click", function (event) {

        const button = event.target.closest(
            ".note-favorite-btn"
        );

        if (!button) return;


        const noteId = button.dataset.noteId;


        if (favoriteNotes.includes(noteId)) {

            favoriteNotes = favoriteNotes.filter(
                (id) => id !== noteId
            );

        } else {

            favoriteNotes.push(noteId);

        }


        saveFavoriteNotes();

        displayFavoriteNotes();

    });



    // =================================
    // 9. RECENTLY VIEWED BOOKS
    // =================================

    const recentSection = document.createElement("section");

    recentSection.className = "categories";

    recentSection.id = "recentlyViewed";


    recentSection.innerHTML = `

        <div class="section-heading">

            <h2>Recently <span>Viewed Books 📖</span></h2>

            <p>Continue learning from the books you opened recently.</p>

        </div>

        <div class="category-grid" id="recentBooksGrid"></div>

        <p id="noRecentBooksMessage" class="no-books-message">

            You haven't viewed any books yet.

        </p>

    `;


    if (notesSection) {

        favoriteNotesSection.after(recentSection);

    }


    const recentBooksGrid = document.getElementById(
        "recentBooksGrid"
    );

    const noRecentBooksMessage = document.getElementById(
        "noRecentBooksMessage"
    );


    let recentBooks = [];


    try {

        recentBooks = JSON.parse(
            localStorage.getItem("recentBooks")
        ) || [];


        if (!Array.isArray(recentBooks)) {
            recentBooks = [];
        }

    } catch (error) {

        recentBooks = [];

    }


    function displayRecentBooks() {

        if (!recentBooksGrid) return;

        recentBooksGrid.innerHTML = "";


        recentBooks.forEach((bookId) => {

            const originalCard = document.querySelector(
                `#bookGrid .book-card[data-book-id="${CSS.escape(bookId)}"]`
            );


            if (originalCard) {

                const recentCard = originalCard.cloneNode(true);

                recentCard.hidden = false;

                recentBooksGrid.appendChild(recentCard);

            }

        });


        if (noRecentBooksMessage) {

            noRecentBooksMessage.hidden =
                recentBooksGrid.children.length !== 0;

        }

        updateFavoriteButtons();

    }


    document.addEventListener("click", function (event) {

        const viewLink = event.target.closest(
            '.book-card a[target="_blank"]'
        );

        if (!viewLink) return;


        const bookCard = viewLink.closest(".book-card");

        if (!bookCard || !bookCard.dataset.bookId) return;


        const bookId = bookCard.dataset.bookId;


        recentBooks = recentBooks.filter(
            (id) => id !== bookId
        );


        recentBooks.unshift(bookId);

        recentBooks = recentBooks.slice(0, 4);


        localStorage.setItem(
            "recentBooks",
            JSON.stringify(recentBooks)
        );


        displayRecentBooks();

    });


    const navLinksContainer = document.querySelector(".nav-links");


    if (navLinksContainer) {

        const recentNavLink = document.createElement("a");

        recentNavLink.href = "#recentlyViewed";

        recentNavLink.textContent = "Recently Viewed";


        const notesNavLink = navLinksContainer.querySelector(
            'a[href="#notes"]'
        );


        if (notesNavLink) {

            navLinksContainer.insertBefore(
                recentNavLink,
                notesNavLink.nextSibling
            );

        }

    }



    // =================================
    // 10. DARK MODE
    // =================================

    const themeToggle = document.getElementById("themeToggle");


    if (themeToggle) {

        const savedTheme = localStorage.getItem("theme");


        if (savedTheme === "dark") {

            document.body.classList.add("dark-mode");

            themeToggle.textContent = "☀️";

        }


        themeToggle.addEventListener("click", function () {

            document.body.classList.toggle("dark-mode");


            const isDark = document.body.classList.contains(
                "dark-mode"
            );


            themeToggle.textContent =
                isDark ? "☀️" : "🌙";


            localStorage.setItem(
                "theme",
                isDark ? "dark" : "light"
            );

        });

    }



    // =================================
    // 11. ACTIVE NAVIGATION
    // =================================

    document.querySelectorAll(".nav-links a").forEach((link) => {

        link.addEventListener("click", function () {

            document.querySelectorAll(
                ".nav-links a"
            ).forEach((item) => {

                item.classList.remove("active");

            });


            this.classList.add("active");

        });

    });



    // =================================
    // 12. FOOTER YEAR
    // =================================

    const copyright = document.querySelector(".copyright");


    if (copyright) {

        copyright.textContent =
            `© ${new Date().getFullYear()} EduLibrary. All Rights Reserved.`;

    }



    // =================================
    // 13. CONTACT FORM
    // =================================

    const contactForm = document.getElementById("contactForm");


    if (contactForm) {

        contactForm.addEventListener("submit", function (event) {

            event.preventDefault();


            const formMessage = document.getElementById(
                "formMessage"
            );


            if (formMessage) {

                formMessage.textContent =
                    "Thank you! Your message has been received.";

            }


            contactForm.reset();

        });

    }



    // =================================
    // 14. BACK TO TOP
    // =================================

    const backToTop = document.getElementById("backToTop");


    if (backToTop) {

        window.addEventListener("scroll", function () {

            backToTop.style.display =
                window.scrollY > 300 ? "block" : "none";

        });


        backToTop.addEventListener("click", function () {

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });

        });

    }



    // =================================
    // 15. DOWNLOAD COUNTER
    // =================================

    function setupDownloadCounter() {

        const cards = document.querySelectorAll(
            ".book-card, .note-card"
        );


        cards.forEach((card) => {

            const pdfLink = card.querySelector(
                'a[href$=".pdf"]'
            );

            if (!pdfLink) return;


            const pdfId = pdfLink.getAttribute("href");

            const storageKey = "download_" + pdfId;


            const count = Number(
                localStorage.getItem(storageKey)
            ) || 0;


            let counter = card.querySelector(
                ".download-count"
            );


            if (!counter) {

                counter = document.createElement("p");

                counter.className = "download-count";

                card.appendChild(counter);

            }


            counter.textContent = `📥 ${count} Downloads`;

            counter.dataset.downloadId = pdfId;

        });


        document.addEventListener("click", function (event) {

            const link = event.target.closest(
                'a[href$=".pdf"]'
            );

            if (!link) return;


            const pdfId = link.getAttribute("href");

            const storageKey = "download_" + pdfId;


            let count = Number(
                localStorage.getItem(storageKey)
            ) || 0;


            count++;


            localStorage.setItem(
                storageKey,
                count
            );


            document.querySelectorAll(
                ".download-count"
            ).forEach((counter) => {

                if (counter.dataset.downloadId === pdfId) {

                    counter.textContent =
                        `📥 ${count} Downloads`;

                }

            });

        });

    }


    setupDownloadCounter();



    // =================================
    // 16. FIREBASE AUTHENTICATION UI
    // =================================

    const loginLink = document.querySelector(
        'a[href="login.html"]'
    );

    const navContainer = document.querySelector(
        ".nav-links"
    );


    const userNameDisplay = document.createElement("span");

    userNameDisplay.className = "nav-btn";

    userNameDisplay.style.display = "none";


    const logoutButton = document.createElement("button");

    logoutButton.type = "button";

    logoutButton.className = "nav-btn";

    logoutButton.textContent = "Logout";

    logoutButton.style.display = "none";


    if (navContainer && loginLink) {

        navContainer.insertBefore(
            userNameDisplay,
            loginLink
        );

        navContainer.insertBefore(
            logoutButton,
            loginLink
        );

    }


    const protectedSections = [

        "library",
        "favorites",
        "notes",
        "favoriteNotes",
        "recentlyViewed"

    ];


    function updateProtectedSections(isLoggedIn) {

        protectedSections.forEach((id) => {

            const section = document.getElementById(id);

            if (section) {

                section.style.display =
                    isLoggedIn ? "" : "none";

            }

        });

    }


    function updateAuthUI(user) {

        currentUser = user;


        if (user) {

            userNameDisplay.textContent =
                "Welcome, " + (
                    user.displayName || user.email
                );


            userNameDisplay.style.display =
                "inline-block";

            logoutButton.style.display =
                "inline-block";


            if (loginLink) {
                loginLink.style.display = "none";
            }

        } else {

            userNameDisplay.style.display = "none";

            logoutButton.style.display = "none";


            if (loginLink) {
                loginLink.style.display = "";
            }

        }


        updateProtectedSections(!!user);

    }


    updateAuthUI(null);



    // =================================
    // 17. FIRESTORE NOTES
    // =================================

    const noteTitleInput = document.getElementById(
        "noteTitle"
    );

    const noteDescriptionInput = document.getElementById(
        "noteDescription"
    );

    const addNoteBtn = document.getElementById(
        "addNoteBtn"
    );

    const noteMessage = document.getElementById(
        "noteMessage"
    );


    // ADD NOTE

    if (addNoteBtn) {

        addNoteBtn.addEventListener("click", async function () {

            const title = noteTitleInput?.value.trim() || "";

            const description =
                noteDescriptionInput?.value.trim() || "";


            if (!currentUser) {

                alert("Please login first to add notes.");

                window.location.href = "login.html";

                return;

            }


            if (!title || !description) {

                if (noteMessage) {

                    noteMessage.textContent =
                        "Please enter both title and description.";

                }

                return;

            }


            addNoteBtn.disabled = true;

            addNoteBtn.textContent = "Saving...";


            try {

                await addDoc(
                    collection(db, "notes"),
                    {

                        title: title,

                        description: description,

                        category: "general",

                        userId: currentUser.uid,

                        userName:
                            currentUser.displayName ||
                            currentUser.email,

                        createdAt: serverTimestamp()

                    }
                );


                if (noteMessage) {

                    noteMessage.textContent =
                        "Your note has been added successfully! 🎉";

                }


                noteTitleInput.value = "";

                noteDescriptionInput.value = "";


            } catch (error) {

                console.error("Error adding note:", error);


                if (noteMessage) {

                    noteMessage.textContent =
                        "Unable to save note. Please try again.";

                }

            } finally {

                addNoteBtn.disabled = false;

                addNoteBtn.textContent = "Add Note →";

            }

        });

    }



    // CREATE FIRESTORE NOTE CARD

    function createFirestoreNote(noteId, noteData) {

        const card = document.createElement("article");

        card.className = "note-card category-card";

        card.dataset.noteId = noteId;

        card.dataset.category =
            noteData.category || "general";
            card.dataset.subject =
    (noteData.subject || "").toLowerCase().trim();

        card.dataset.firestoreNote = "true";


       // Get selected language
const isUrdu = document.documentElement.lang === "ur";

// Note Title
const title = document.createElement("h3");

title.textContent = isUrdu
    ? (noteData.titleUr || noteData.title || "بغیر عنوان کے نوٹ")
    : (noteData.title || "Untitled Note");


// Note Description
const description = document.createElement("p");

description.textContent = isUrdu
    ? (noteData.descriptionUr || noteData.description || "")
    : (noteData.description || "");


// Note Author
const author = document.createElement("small");

author.textContent = isUrdu
    ? "شامل کرنے والے: " + (noteData.userName || "طالب علم")
    : "Added by: " + (noteData.userName || "Student");


// Add elements to card
card.appendChild(title);
card.appendChild(description);
card.appendChild(author);


        // PDF LINK

        if (noteData.file && noteData.file.trim() !== "") {

            const pdfButton = document.createElement("a");

            pdfButton.href = noteData.file.trim();

            pdfButton.textContent = "📄 Open PDF";

            pdfButton.target = "_blank";

            pdfButton.rel = "noopener noreferrer";


            pdfButton.style.backgroundColor = "#6536C8";

            pdfButton.style.color = "#FFFFFF";

            pdfButton.style.padding = "10px 18px";

            pdfButton.style.borderRadius = "8px";

            pdfButton.style.textDecoration = "none";

            pdfButton.style.display = "inline-block";

            pdfButton.style.marginTop = "12px";


            card.appendChild(pdfButton);

        }


        // NOTE FAVORITE BUTTON

        addNoteFavoriteButton(card);


        // EDIT AND DELETE FOR OWNER

        if (
            currentUser &&
            currentUser.uid === noteData.userId
        ) {

            const editButton = document.createElement("button");

            editButton.type = "button";

            editButton.className = "edit-note-btn";

            editButton.textContent = "✏️ Edit";


            const deleteButton = document.createElement("button");

            deleteButton.type = "button";

            deleteButton.className = "delete-note-btn";

            deleteButton.textContent = "🗑️ Delete";


            card.appendChild(editButton);

            card.appendChild(deleteButton);


            editButton.addEventListener("click", async function () {

                const newTitle = prompt(
                    "Enter new note title:",
                    noteData.title
                );

                if (newTitle === null) return;


                const newDescription = prompt(
                    "Enter new note description:",
                    noteData.description
                );

                if (newDescription === null) return;


                if (
                    !newTitle.trim() ||
                    !newDescription.trim()
                ) {

                    alert(
                        "Title and description cannot be empty."
                    );

                    return;

                }


                try {

                    await updateDoc(
                        doc(db, "notes", noteId),
                        {

                            title: newTitle.trim(),

                            description: newDescription.trim()

                        }
                    );


                    alert("Note updated successfully!");

                } catch (error) {

                    console.error("Edit error:", error);

                    alert("Unable to update note.");

                }

            });


            deleteButton.addEventListener("click", async function () {

                const confirmed = confirm(
                    "Are you sure you want to delete this note?"
                );

                if (!confirmed) return;


                try {

                    await deleteDoc(
                        doc(db, "notes", noteId)
                    );


                    favoriteNotes = favoriteNotes.filter(
                        (id) => id !== noteId
                    );


                    saveFavoriteNotes();

                    displayFavoriteNotes();


                } catch (error) {

                    console.error("Delete error:", error);

                    alert("Unable to delete note.");

                }

            });

        }


        return card;

    }



    // LOAD NOTES FROM FIRESTORE

    onSnapshot(
        collection(db, "notes"),

        function (snapshot) {

            if (!notesGrid) return;


            notesGrid.querySelectorAll(
                '[data-firestore-note="true"]'
            ).forEach((card) => {

                card.remove();

            });


            snapshot.forEach((documentSnapshot) => {

                const noteData = documentSnapshot.data();

                const card = createFirestoreNote(
                    documentSnapshot.id,
                    noteData
                );


                notesGrid.appendChild(card);

            });


            notesCards = Array.from(
                notesGrid.querySelectorAll(".note-card")
            );


            displayFavoriteNotes();

            filterNotes();

            setupDownloadCounter();

        },


        function (error) {

            console.error(
                "Error loading notes:",
                error
            );

        }

    );
    // UPDATE NOTES WHEN LANGUAGE CHANGES

document.addEventListener("languageChanged", async function () {

    if (!notesGrid) return;

    try {

        const snapshot = await getDocs(collection(db, "notes"));

        notesGrid.querySelectorAll(
            '[data-firestore-note="true"]'
        ).forEach((card) => {
            card.remove();
        });

        snapshot.forEach((documentSnapshot) => {

            const noteData = documentSnapshot.data();

            const card = createFirestoreNote(
                documentSnapshot.id,
                noteData
            );

            notesGrid.appendChild(card);

        });

        notesCards = Array.from(
            notesGrid.querySelectorAll(".note-card")
        );

        displayFavoriteNotes();
        filterNotes();
        setupDownloadCounter();

    } catch (error) {

        console.error("Error updating notes language:", error);

    }

});



    // =================================
    // 18. FIREBASE LOGIN STATUS
    // =================================

    onAuthStateChanged(auth, async function (user) {

        updateAuthUI(user);


        if (user) {

            await loadBookFavorites(user);

        } else {

            favoritesLoaded = false;

        }


        if (!notesGrid) return;


        getDocs(collection(db, "notes")).then((snapshot) => {

            snapshot.forEach((documentSnapshot) => {

                const noteData = documentSnapshot.data();


                const existingCard = notesGrid.querySelector(
                    `[data-note-id="${CSS.escape(documentSnapshot.id)}"]`
                );


                if (existingCard) {

                    const newCard = createFirestoreNote(
                        documentSnapshot.id,
                        noteData
                    );


                    existingCard.replaceWith(newCard);

                }

            });


            notesCards = Array.from(
                notesGrid.querySelectorAll(".note-card")
            );


            displayFavoriteNotes();

            filterNotes();

        }).catch((error) => {

            console.error(
                "Error refreshing notes:",
                error
            );

        });

    });



    // =================================
    // 19. PROTECT NAVIGATION
    // =================================

    document.addEventListener("click", function (event) {

        const link = event.target.closest("a");

        const favoriteButton = event.target.closest(
            ".favorite-btn, .note-favorite-btn"
        );


        if (currentUser) return;


        let requiresLogin = false;


        if (favoriteButton) {
            requiresLogin = true;
        }


        if (link) {

            const href = link.getAttribute("href") || "";


            if (href.startsWith("#")) {

                const targetId = href.substring(1);

                if (protectedSections.includes(targetId)) {
                    requiresLogin = true;
                }

            }


            if (
                link.closest(".book-card") ||
                link.closest(".note-card")
            ) {

                requiresLogin = true;

            }

        }


        if (requiresLogin) {

            event.preventDefault();

            event.stopImmediatePropagation();

            window.location.href = "login.html";

        }

    }, true);



    // =================================
    // 20. LOGOUT
    // =================================

    if (logoutButton) {

        logoutButton.addEventListener("click", async function () {

            try {

                await signOut(auth);

                alert("You have logged out successfully!");

                window.location.href = "index.html";


            } catch (error) {

                console.error("Logout error:", error);

                alert("Logout failed. Please try again.");

            }

        });

    }



    // =================================
    // 21. MOBILE HAMBURGER MENU
    // =================================

    const menuToggle = document.getElementById(
        "menuToggle"
    );

    const navLinks = document.getElementById(
        "navLinks"
    );


    if (menuToggle && navLinks) {

        menuToggle.addEventListener("click", function () {

            navLinks.classList.toggle("active");


            const isOpen = navLinks.classList.contains(
                "active"
            );


            menuToggle.textContent =
                isOpen ? "✕" : "☰";


            menuToggle.setAttribute(
                "aria-expanded",
                isOpen
            );


            menuToggle.setAttribute(
                "aria-label",
                isOpen
                    ? "Close navigation menu"
                    : "Open navigation menu"
            );

        });


        navLinks.addEventListener("click", function (event) {

            if (event.target.closest("a")) {

                navLinks.classList.remove("active");

                menuToggle.textContent = "☰";

                menuToggle.setAttribute(
                    "aria-expanded",
                    "false"
                );

                menuToggle.setAttribute(
                    "aria-label",
                    "Open navigation menu"
                );

            }

        });

    }



    // =================================
    // 22. CATEGORY CARD CLICK EFFECT
    // =================================

    document.querySelectorAll(
        ".category-card"
    ).forEach((card) => {

        card.addEventListener("click", function (event) {

            if (
                event.target.closest("a") ||
                event.target.closest("button") ||
                this.classList.contains("book-card") ||
                this.classList.contains("note-card")
            ) {

                return;

            }


            this.classList.toggle("selected");

        });

    });



    // =================================
    // 23. INITIAL DISPLAY
    // =================================

    displayFavorites();

    displayFavoriteNotes();

    displayRecentBooks();

    updateFavoriteButtons();

    updateNoteFavoriteButtons();

    filterBooks();

    filterNotes();


    console.log("EduLibrary JavaScript loaded successfully!");

    console.log("Worldwide Book Search is ready!");

    console.log("Book Favorites feature is ready!");

    console.log("Notes Favorites feature is ready!");

    console.log("Firebase Notes feature is ready!");

});



// =================================
// =================================
// 24. WORLDWIDE NOTES SEARCH
// =================================

const worldwideNotesInput = document.getElementById("worldwideNotesInput");
const worldwideNotesBtn = document.getElementById("worldwideNotesBtn");
const worldwideNotesResults = document.getElementById("worldwideNotesResults");

if (worldwideNotesInput && worldwideNotesBtn && worldwideNotesResults) {

    function searchWorldwideNotes() {

        const searchValue = worldwideNotesInput.value.trim();

        if (!searchValue) {
            worldwideNotesResults.textContent =
                "Please enter a subject or topic to search.";
            return;
        }

        const resources = [
            {
                name: "OpenStax",
                description: "Free educational textbooks and study material.",
                url: "https://www.google.com/search?q=" +
                    encodeURIComponent("site:openstax.org " + searchValue)
            },
            {
                name: "Khan Academy",
                description: "Free lessons and practice exercises.",
                url: "https://www.google.com/search?q=" +
                    encodeURIComponent("site:khanacademy.org " + searchValue)
            },
            {
                name: "MIT OpenCourseWare",
                description: "Free university-level study material.",
                url: "https://www.google.com/search?q=" +
                    encodeURIComponent("site:ocw.mit.edu " + searchValue)
            },
            {
                name: "OER Commons",
                description: "Open educational resources for students.",
                url: "https://www.google.com/search?q=" +
                    encodeURIComponent("site:oercommons.org " + searchValue)
            },
            {
                name: "MDN Web Docs",
                description: "Web development guides and tutorials.",
                url: "https://www.google.com/search?q=" +
                    encodeURIComponent("site:developer.mozilla.org " + searchValue)
            }
        ];

        worldwideNotesResults.innerHTML = "";

        const heading = document.createElement("h3");
        heading.textContent = "🌍 Resources for: " + searchValue;

        const grid = document.createElement("div");
        grid.className = "category-grid";

        resources.forEach(function(resource) {

            const card = document.createElement("div");
            card.className = "category-card";

            const icon = document.createElement("div");
            icon.className = "icon";
            icon.textContent = "📚";

            const title = document.createElement("h3");
            title.textContent = resource.name;

            const description = document.createElement("p");
            description.textContent = resource.description;

            const link = document.createElement("a");
            link.href = resource.url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "Explore Resources →";

            card.append(icon, title, description, link);
            grid.appendChild(card);

        });

        worldwideNotesResults.append(heading, grid);

    }

    worldwideNotesBtn.addEventListener("click", searchWorldwideNotes);

    worldwideNotesInput.addEventListener("keydown", function(event) {
        if (event.key === "Enter") {
            searchWorldwideNotes();
        }
    });

} else {
    console.error("Worldwide Notes Search HTML elements not found!");
}