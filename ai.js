function initializeAIChat() {

    const chatToggle = document.getElementById("aiChatToggle");
    const chatWindow = document.getElementById("aiChatWindow");
    const chatClose = document.getElementById("aiChatClose");
    const chatForm = document.getElementById("aiChatForm");
    const chatInput = document.getElementById("aiChatInput");
    const chatMessages = document.getElementById("aiChatMessages");
    const sendButton = document.getElementById("aiSendButton");

    if (!chatToggle || !chatWindow || !chatForm) {
        console.error("AI Chat elements not found!");
        return;
    }

    let conversationHistory = [];

    // Open and close chat
    chatToggle.addEventListener("click", function () {
        chatWindow.classList.toggle("ai-chat-hidden");
    });

    chatClose.addEventListener("click", function () {
        chatWindow.classList.add("ai-chat-hidden");
    });

    // Display messages
    function addMessage(text, className) {

        const message = document.createElement("div");

        message.className = className;
        message.textContent = text;

        chatMessages.appendChild(message);
        chatMessages.scrollTop = chatMessages.scrollHeight;

        return message;
    }

    // Send question
    chatForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const question = chatInput.value.trim();

        if (!question) return;

        addMessage(question, "user-message");

        chatInput.value = "";

        sendButton.disabled = true;
        sendButton.textContent = "Wait...";

        const loadingMessage = addMessage(
            "EduLibrary AI is thinking...",
            "ai-message"
        );

        try {

            const response = await fetch("/api/chat", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    message: question,
                    history: conversationHistory
                })

            });

            const data = await response.json();

            loadingMessage.remove();

            if (!response.ok) {
                throw new Error(data.error || "AI request failed.");
            }

            const answer = data.answer;

            addMessage(answer, "ai-message");

            conversationHistory.push(
                { role: "user", text: question },
                { role: "model", text: answer }
            );

            conversationHistory = conversationHistory.slice(-8);

        } catch (error) {

            loadingMessage.textContent =
                "Sorry! AI se connection nahi ho saka. Please try again.";

            console.error("AI Chat Error:", error);

        } finally {

            sendButton.disabled = false;
            sendButton.textContent = "Send";

            chatInput.focus();

        }

    });

    console.log("EduLibrary AI Chat initialized successfully!");

}


// Initialize after checking document state
if (document.readyState === "loading") {

    document.addEventListener("DOMContentLoaded", initializeAIChat);

} else {

    initializeAIChat();

}