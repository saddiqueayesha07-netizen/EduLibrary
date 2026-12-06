import { auth, db } from "./firebase.js";

import {
    collection,
    addDoc,
    onSnapshot,
    deleteDoc,
    doc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import {
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";


// HTML Elements

const noteForm = document.getElementById("noteForm");
const notesList = document.getElementById("notesList");
const logoutBtn = document.getElementById("logoutBtn");


// =================================
// ADD NEW NOTE
// =================================

noteForm.addEventListener("submit", async (e) => {

    e.preventDefault();

    const title = document.getElementById("noteTitle").value.trim();

    const description = document.getElementById("noteDescription").value.trim();

    const titleUr = document.getElementById("noteTitleUr").value.trim();

    const descriptionUr = document.getElementById("noteDescriptionUr").value.trim();

    const subject = document.getElementById("noteSubject").value.trim();

    const category = document.getElementById("noteCategory").value;

    const file = document.getElementById("noteFile").value.trim();


    if (
        !title ||
        !description ||
        !titleUr ||
        !descriptionUr ||
        !subject ||
        !category ||
        !file
    ) {

        alert("Please fill in all fields.");

        return;

    }


    const addNoteBtn = document.getElementById("addNoteBtn");

    addNoteBtn.disabled = true;

    addNoteBtn.textContent = "Saving...";


    try {

        const docRef = await addDoc(collection(db, "notes"), {

            title: title,

            description: description,

            titleUr: titleUr,

            descriptionUr: descriptionUr,

            subject: subject,

            category: category,

            file: file,

            createdAt: serverTimestamp()

        });


        console.log("Note ID:", docRef.id);

        alert("Note added successfully!");

        noteForm.reset();


    } catch (error) {

        console.error("Add Note Error:", error);

        alert("Error: " + error.message);

    } finally {

        addNoteBtn.disabled = false;

        addNoteBtn.textContent = "Add Note";

    }

});


// =================================
// DISPLAY NOTES
// =================================

onSnapshot(
    collection(db, "notes"),

    (snapshot) => {

        notesList.innerHTML = "";


        if (snapshot.empty) {

            notesList.textContent = "No notes available.";

            return;

        }


        snapshot.forEach((docSnap) => {

            const note = docSnap.data();

            const card = document.createElement("div");

            card.className = "admin-note";


            const title = document.createElement("h3");

            title.textContent = "English Title: " + (note.title || "");


            const titleUr = document.createElement("h3");

            titleUr.textContent = "Urdu Title: " + (note.titleUr || "Not added");


            const subject = document.createElement("p");

            subject.textContent = "Subject: " + (note.subject || "");


            const category = document.createElement("p");

            category.textContent = "Category: " + (note.category || "Uncategorized");


            const description = document.createElement("p");

            description.textContent = "English Description: " + (note.description || "");


            const descriptionUr = document.createElement("p");

            descriptionUr.textContent = "Urdu Description: " + (note.descriptionUr || "Not added");


            const file = document.createElement("p");

            file.textContent = "PDF: " + (note.file || "");


            const deleteBtn = document.createElement("button");

            deleteBtn.type = "button";

            deleteBtn.textContent = "Delete Note";


            deleteBtn.addEventListener("click", async () => {

                if (confirm("Are you sure you want to delete this note?")) {

                    try {

                        await deleteDoc(doc(db, "notes", docSnap.id));

                        alert("Note deleted successfully!");

                    } catch (error) {

                        console.error(error);

                        alert(error.message);

                    }

                }

            });


            card.append(
                title,
                titleUr,
                subject,
                category,
                description,
                descriptionUr,
                file,
                deleteBtn
            );


            notesList.appendChild(card);

        });

    },

    (error) => {

        console.error("Notes Loading Error:", error);

        notesList.textContent = "Error loading notes: " + error.message;

    }

);


// =================================
// LOGOUT
// =================================

logoutBtn.addEventListener("click", async () => {

    try {

        await signOut(auth);

        window.location.href = "login.html";

    } catch (error) {

        alert(error.message);

    }

});