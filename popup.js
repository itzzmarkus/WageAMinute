document.addEventListener('DOMContentLoaded', () => {
    const dropdownTrigger = document.getElementById('dropdown-trigger');
    const dropdownMenu = document.getElementById('dropdown-menu');
    const selectedValueSpan = document.getElementById('selected-value');
    const dropdownItems = document.querySelectorAll('.dropdown-item');

    const priceInput = document.getElementById('price');
    const currencySelect = document.getElementById('currency');
    const currencySymbol = document.getElementById('currency-symbol');
    const saveBtn = document.getElementById('save-btn');

    chrome.storage.local.get(['wageAmount', 'wageType', 'currencyCode'], (result) => {
        if (result.wageAmount) priceInput.value = result.wageAmount;
        if (result.wageType) selectedValueSpan.textContent = result.wageType;
        if (result.currencyCode) {
            currencySelect.value = result.currencyCode;
            updateCurrencySymbol(result.currencyCode);
        }
    });

    dropdownTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdownMenu.classList.toggle('hidden');
    });

    dropdownItems.forEach(item => {
        item.addEventListener('click', (e) => {
            const value = e.target.getAttribute('data-value');
            selectedValueSpan.textContent = value;
            dropdownMenu.classList.add('hidden');
        });
    });

    document.addEventListener('click', (e) => {
        if (!dropdownTrigger.contains(e.target) && !dropdownMenu.contains(e.target)) {
            dropdownMenu.classList.add('hidden');
        }
    });

    const updateCurrencySymbol = (code) => {
        if (code === 'EUR') currencySymbol.textContent = '€';
        else currencySymbol.textContent = '$';
    };

    currencySelect.addEventListener('change', (e) => {
        updateCurrencySymbol(e.target.value);
    });

    saveBtn.addEventListener('click', () => {
        const wageAmount = parseFloat(priceInput.value);
        const wageType = selectedValueSpan.textContent;
        const currencyCode = currencySelect.value;

        if (!wageAmount || wageAmount <= 0) {
            saveBtn.textContent = 'Enter a valid number!';
            saveBtn.classList.replace('bg-lime-400', 'bg-red-400');
            setTimeout(() => {
                saveBtn.textContent = 'Save Settings';
                saveBtn.classList.replace('bg-red-400', 'bg-lime-400');
            }, 2000);
            return;
        }

        chrome.storage.local.set({
            wageAmount: wageAmount,
            wageType: wageType,
            currencyCode: currencyCode
        }, () => {
            const originalText = saveBtn.textContent;
            saveBtn.textContent = 'Saved!';
            saveBtn.classList.replace('bg-lime-400', 'bg-white');

            setTimeout(() => {
                saveBtn.textContent = originalText;
                saveBtn.classList.replace('bg-white', 'bg-lime-400');
            }, 1500);
        });
    });
});