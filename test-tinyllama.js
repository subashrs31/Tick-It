/**
 * Test TinyLlama Integration
 * Run this to verify TinyLlama is working with your app
 * 
 * Usage: node test-tinyllama.js
 */

async function testTinyLlama() {
    const baseURL = 'http://localhost:11434';

    console.log('🧪 Testing TinyLlama Integration...\n');

    // Test 1: Check if Ollama is running
    try {
        const response = await fetch(`${baseURL}/api/tags`);
        const data = await response.json();

        console.log('✅ Ollama is running');
        console.log('📋 Available models:');
        data.models.forEach(model => {
            console.log(`   - ${model.name} (${(model.size / 1024 / 1024 / 1024).toFixed(2)} GB)`);
        });
        console.log('');

        // Check if TinyLlama is available
        const hasTinyLlama = data.models.some(m => m.name.includes('tinyllama'));
        if (hasTinyLlama) {
            console.log('✅ TinyLlama model is installed\n');
        } else {
            console.log('❌ TinyLlama model not found');
            console.log('   Run: docker exec -it zenith_ollama ollama pull tinyllama\n');
            return;
        }

    } catch (error) {
        console.error('❌ Cannot connect to Ollama:', error.message);
        console.log('   Make sure Docker is running: docker-compose up -d\n');
        return;
    }

    // Test 2: Generate a simple task list
    console.log('🤖 Generating AI task suggestions...\n');

    try {
        const generateResponse = await fetch(`${baseURL}/api/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: 'tinyllama',
                prompt: 'You are a project manager. List exactly 3 tasks for building a simple todo app. Format as a JSON array of strings.',
                stream: false
            })
        });

        const result = await generateResponse.json();

        console.log('📝 AI Response:');
        console.log(result.response);
        console.log('');

        console.log('✅ TinyLlama integration is working!\n');
        console.log('🎉 Your app can now use AI task suggestions');

    } catch (error) {
        console.error('❌ Generation failed:', error.message);
    }
}

// Run the test
testTinyLlama().catch(console.error);
