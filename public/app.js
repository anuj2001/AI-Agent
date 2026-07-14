document.addEventListener('DOMContentLoaded', () => {
    const triggerBtn = document.getElementById('triggerBtn');
    const btnContent = triggerBtn.querySelector('.btn-content');
    const btnLoading = triggerBtn.querySelector('.btn-loading');
    const notification = document.getElementById('notification');

    triggerBtn.addEventListener('click', async () => {
        // Update UI to loading state
        triggerBtn.disabled = true;
        btnContent.classList.add('hidden');
        btnLoading.classList.remove('hidden');
        notification.classList.add('hidden');

        try {
            // Trigger the AI Agent pipeline on the backend
            const response = await fetch('/api/trigger', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();

            if (data.success) {
                // Show success notification
                notification.classList.remove('hidden');
            } else {
                throw new Error(data.message || 'Failed to trigger pipeline');
            }
        } catch (error) {
            console.error('Error triggering pipeline:', error);
            alert('Failed to trigger the AI Agent. Check the server logs.');
        } finally {
            // Reset button state
            triggerBtn.disabled = false;
            btnLoading.classList.add('hidden');
            btnContent.classList.remove('hidden');
        }
    });
});
