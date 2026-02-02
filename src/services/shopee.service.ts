import { Request, Response } from "express";
import { getBrowser } from "../utils/browser";

export async function getShopeeData(req: Request, res: Response) {
  const { storeId, dealId } = req.query;
  let page = null;

  if (!storeId || !dealId) {
    return res.status(400).json({
      message: "storeId and dealId are required"
    });
  }

  try {
    const browser = await getBrowser();
    page = await browser.newPage();
    
    // Optimize page loading - Relaxed for debugging
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      // Log requests to see what is actually happening
      // console.log(`Request: ${req.url()}`); 
      req.continue();
    });
    
    // Log responses to debug pattern matching
    page.on('response', (resp) => {
        const url = resp.url();
        if (url.includes('/api/v4/pdp/get_pc') || url.includes('/api/v4/pdp/get_rw')) {
            console.log(`Matched API URL: ${url} | Status: ${resp.status()}`);
        }
    });

    const targetUrl = `https://shopee.tw/a-i.${storeId}.${dealId}`;
    console.log(`Navigating to: ${targetUrl}`);

    // Promise to wait for the specific API response
    const apiResponsePromise = page.waitForResponse(response => {
      const url = response.url();
      // Match more loosely to catch variations
      return (url.includes('/api/v4/pdp/get_pc') || url.includes('/api/v4/pdp/get_rw')) 
             && response.status() === 200 
             && response.request().method() === 'GET';
    }, { timeout: 30000 }); // Increased timeout to 30s

    // Navigate to the page
    // waitUntil: 'networkidle2' is often better for SPAs than domcontentloaded
    await page.goto(targetUrl, { waitUntil: 'networkidle2', timeout: 60000 });
    
    // Simulate human behavior (scroll) to trigger potential lazy loading or bot checks
    await page.evaluate(async () => {
        await new Promise<void>((resolve) => {
            let totalHeight = 0;
            const distance = 100;
            const timer = setInterval(() => {
                const scrollHeight = document.body.scrollHeight;
                window.scrollBy(0, distance);
                totalHeight += distance;

                if (totalHeight >= scrollHeight || totalHeight > 2000) {
                    clearInterval(timer);
                    resolve();
                }
            }, 100);
        });
    });

    // Wait for the API response
    console.log("Waiting for API response...");
    const apiResponse = await apiResponsePromise;
    const data = await apiResponse.json();

    console.log(`Successfully scraped data for storeId: ${storeId}, dealId: ${dealId}`);
    return res.json(data);

  } catch (error: any) {
    console.error(`Error scraping data: ${error.message}`);
    return res.status(500).json({
      message: "Failed to fetch data",
      error: error.message
    });
  } finally {
    if (page) {
      await page.close().catch(e => console.error("Error closing page:", e));
    }
  }
}