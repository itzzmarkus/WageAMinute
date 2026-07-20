chrome.storage.local.get(['wageAmount', 'wageType', 'currencyCode'], (result) => {
    if (!result.wageAmount) return;

    let hourlyWage = parseFloat(result.wageAmount);
    if (result.wageType === 'yearly') {
        hourlyWage = hourlyWage / 2080;
    }

    const currencySymbol = result.currencyCode === 'EUR' ? '€' : '$';
    const escapedSymbol = currencySymbol === '$' ? '\\$' : '€';
    const priceRegex = new RegExp(`${escapedSymbol}\\s?(\\d{1,3}(?:,\\d{3})*(?:\\.\\d{2})?)`, 'g');

    function replacePricesInTextNode(node) {
        const originalText = node.nodeValue;
        if (!originalText.includes(currencySymbol)) return;

        const newText = originalText.replace(priceRegex, (match, priceString) => {
            const cleanPrice = parseFloat(priceString.replace(/,/g, ''));
            if (isNaN(cleanPrice)) return match;
            const hours = (cleanPrice / hourlyWage).toFixed(1);
            if (hours < 0.2) return match;
            if (hours < 1) return `${hours * 60} mins`;
            return `${hours} hrs`;
        });

        if (newText !== originalText) {
            node.nodeValue = newText;
        }
    }

    function walkDOM() {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
        let node;
        const nodesToReplace = [];

        while ((node = walker.nextNode())) {
            const parentElement = node.parentElement;
            if (!parentElement) continue;

            const parentName = parentElement.nodeName.toLowerCase();

            if (parentName !== 'script' && parentName !== 'style' && parentName !== 'noscript') {
                if (!parentElement.closest('.a-price')) {
                    nodesToReplace.push(node);
                }
            }
        }
        nodesToReplace.forEach(replacePricesInTextNode);
    }

    function fixAmazonPrices() {
        const amazonPrices = document.querySelectorAll('.a-price');

        amazonPrices.forEach(priceContainer => {
            if (priceContainer.classList.contains('wage-converted')) return;

            let cleanPrice = NaN;

            const hiddenPrice = priceContainer.querySelector('.a-offscreen');
            if (hiddenPrice && hiddenPrice.textContent.includes(currencySymbol)) {
                const match = hiddenPrice.textContent.match(priceRegex);
                if (match) {
                    const priceString = match[0].replace(currencySymbol, '').replace(/,/g, '');
                    cleanPrice = parseFloat(priceString);
                }
            }

            if (isNaN(cleanPrice)) {
                const symbolEl = priceContainer.querySelector('.a-price-symbol');
                const wholeEl = priceContainer.querySelector('.a-price-whole');
                const fractionEl = priceContainer.querySelector('.a-price-fraction');

                if (symbolEl && symbolEl.textContent.includes(currencySymbol) && wholeEl && fractionEl) {
                    // Strip out everything except the raw numbers
                    const wholeNum = wholeEl.textContent.replace(/[^0-9]/g, '');
                    const fractionNum = fractionEl.textContent.replace(/[^0-9]/g, '');
                    cleanPrice = parseFloat(`${wholeNum}.${fractionNum}`);
                }
            }

            if (!isNaN(cleanPrice)) {
                const hours = (cleanPrice / hourlyWage).toFixed(1);
                if (hours >= 0.1) {
                    if (hours < 1) {
                        priceContainer.innerHTML = `<span style="color: inherit;">${hours * 60} mins</span>`;
                        priceContainer.classList.add('wage-converted');
                    } else {
                        priceContainer.innerHTML = `<span style="color: inherit;">${hours} hrs</span>`;
                        priceContainer.classList.add('wage-converted');
                    }
                }
            }
        });
    }

    fixAmazonPrices();
    walkDOM();

    const observer = new MutationObserver((mutations) => {
        let shouldWalk = false;
        for (let mutation of mutations) {
            if (mutation.addedNodes.length > 0) {
                shouldWalk = true;
                break;
            }
        }
        if (shouldWalk) {
            fixAmazonPrices();
            walkDOM();
        }
    });

    observer.observe(document.body, { childList: true, subtree: true });
});