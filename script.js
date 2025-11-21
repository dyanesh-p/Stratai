document.addEventListener('DOMContentLoaded', () => {
    // Configuration
    const EMAIL_FORMATTER_WEBHOOK = 'https://n8n.srv1104513.hstgr.cloud/webhook/d724a305-5403-4dfe-87a2-5baae9a13943';
    const MAIL_TESTING_WEBHOOK = 'https://n8n.srv1104513.hstgr.cloud/webhook/d724a305-5403-4dfe-87a2-5baae9a13943';

    // DOM Elements - Main
    const instructionsInput = document.getElementById('instructions');
    const emailBodyInput = document.getElementById('emailBody');
    const processBtn = document.getElementById('processBtn');
    const clearBtn = document.getElementById('clearBtn');
    const resultOutput = document.getElementById('resultOutput');
    const outputContainer = document.getElementById('outputContainer');
    const loader = document.getElementById('loader');
    const placeholderState = document.querySelector('.placeholder-state');
    const copyBtn = document.getElementById('copyBtn');
    const statusBadge = document.getElementById('statusBadge');
    const statusText = document.getElementById('statusText');

    // DOM Elements - Navigation
    const navEmailFormatter = document.getElementById('navEmailFormatter');
    const navMailTesting = document.getElementById('navMailTesting');

    // DOM Elements - Modal
    const mailTestingModal = document.getElementById('mailTestingModal');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const mailTestingForm = document.getElementById('mailTestingForm');

    // State
    let isProcessing = false;

    // --- Event Listeners ---

    // Navigation
    navMailTesting.addEventListener('click', (e) => {
        e.preventDefault();
        openModal();
    });

    navEmailFormatter.addEventListener('click', (e) => {
        e.preventDefault();
        // Already on the page, maybe scroll to top or reset?
        // For now, just ensure modal is closed
        closeModal();
    });

    // Modal
    closeModalBtn.addEventListener('click', closeModal);
    mailTestingModal.addEventListener('click', (e) => {
        if (e.target === mailTestingModal) closeModal();
    });

    // Main Form
    processBtn.addEventListener('click', handleProcessEmailFormatter);
    clearBtn.addEventListener('click', handleClear);
    copyBtn.addEventListener('click', handleCopy);

    // Mail Testing Form
    mailTestingForm.addEventListener('submit', handleMailTestingSubmit);

    // --- Functions ---

    function openModal() {
        mailTestingModal.classList.remove('hidden');
        navMailTesting.classList.add('active');
        navEmailFormatter.classList.remove('active');
    }

    function closeModal() {
        mailTestingModal.classList.add('hidden');
        navMailTesting.classList.remove('active');
        navEmailFormatter.classList.add('active');
    }

    // 1. Email Formatter Logic
    async function handleProcessEmailFormatter() {
        if (isProcessing) return;

        const instructions = instructionsInput.value.trim();
        const emailBody = emailBodyInput.value.trim();

        if (!emailBody) {
            alert('Please enter some email content to process.');
            return;
        }

        setLoading(true);

        try {
            const payload = {
                instructions: instructions,
                email_body: emailBody
            };

            console.log('Sending to Email Formatter:', payload);
            const result = await callWebhook(EMAIL_FORMATTER_WEBHOOK, payload);
            displayResult(result);
            showStatus('Success', 'success');

        } catch (error) {
            console.error('Error:', error);
            displayResult(`Error: ${error.message}`);
            showStatus('Error', 'error');
        } finally {
            setLoading(false);
        }
    }

    // 2. Mail Testing Logic
    async function handleMailTestingSubmit(e) {
        e.preventDefault();
        if (isProcessing) return;

        // Get values
        const leadId = document.getElementById('leadId').value;
        const flowName = document.getElementById('flowName').value;
        const stepNumber = document.getElementById('stepNumber').value;
        const prompt = document.getElementById('prompt').value;

        // Close modal and show loader on main screen
        closeModal();
        setLoading(true);

        // Update UI to show what's happening
        placeholderState.classList.add('hidden');
        resultOutput.classList.add('hidden');
        // Maybe update loader text?
        document.querySelector('.loader p').textContent = 'Running Mail Test...';

        try {
            const payload = {
                lead_id: leadId,
                flow_name: flowName,
                step_number: stepNumber,
                prompt: prompt
            };

            console.log('Sending to Mail Testing:', payload);
            const result = await callWebhook(MAIL_TESTING_WEBHOOK, payload);

            // Check for the specific success message and format it nicely
            let displayMessage = result;
            try {
                // If result is a JSON string, parse it
                const parsed = typeof result === 'string' ? JSON.parse(result) : result;
                if (parsed.message === "Workflow was started") {
                    displayMessage = "✨ Success! Dyanesh, you will receive an email shortly.\n\nCheck your inbox for the results!";
                }
            } catch (e) {
                // If parsing fails, check if it's the raw string
                if (result.includes("Workflow was started")) {
                    displayMessage = "✨ Success! Dyanesh, you will receive an email shortly.\n\nCheck your inbox for the results!";
                }
            }

            // Display result in the main output area
            displayResult(displayMessage);
            showStatus('Test Completed', 'success');

        } catch (error) {
            console.error('Error:', error);
            displayResult(`Error running test: ${error.message}`);
            showStatus('Test Failed', 'error');
        } finally {
            setLoading(false);
            document.querySelector('.loader p').textContent = 'Agent is thinking...'; // Reset text
        }
    }

    // Shared API Helper
    async function callWebhook(url, payload) {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error(`API Error: ${response.statusText}`);
        }

        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
            const data = await response.json();
            return data.output || data.text || data.result || JSON.stringify(data, null, 2);
        } else {
            return await response.text();
        }
    }

    // UI Helpers
    function handleClear() {
        emailBodyInput.value = '';
        instructionsInput.value = 'Fix grammar and make it professional';
        resetOutput();
    }

    async function handleCopy() {
        if (!resultOutput.value) return;

        try {
            await navigator.clipboard.writeText(resultOutput.value);
            const originalText = copyBtn.innerHTML;
            copyBtn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
            setTimeout(() => {
                copyBtn.innerHTML = originalText;
            }, 2000);
        } catch (err) {
            console.error('Failed to copy:', err);
        }
    }

    function setLoading(loading) {
        isProcessing = loading;
        if (loading) {
            processBtn.disabled = true;
            processBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processing...';
            loader.classList.remove('hidden');
            placeholderState.classList.add('hidden');
            resultOutput.classList.add('hidden');
            statusBadge.classList.add('hidden');
        } else {
            processBtn.disabled = false;
            processBtn.innerHTML = '<span>Process with AI</span><i class="fa-solid fa-wand-magic-sparkles"></i>';
            loader.classList.add('hidden');
        }
    }

    function displayResult(text) {
        resultOutput.value = text;
        resultOutput.classList.remove('hidden');
        placeholderState.classList.add('hidden');
        copyBtn.disabled = false;
    }

    function resetOutput() {
        resultOutput.value = '';
        resultOutput.classList.add('hidden');
        placeholderState.classList.remove('hidden');
        copyBtn.disabled = true;
        statusBadge.classList.add('hidden');
    }

    function showStatus(text, type) {
        statusBadge.classList.remove('hidden');
        statusText.textContent = text;

        statusBadge.style.background = type === 'success' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)';
        statusBadge.style.color = type === 'success' ? '#10b981' : '#ef4444';
        statusBadge.style.border = `1px solid ${type === 'success' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`;
    }
});
