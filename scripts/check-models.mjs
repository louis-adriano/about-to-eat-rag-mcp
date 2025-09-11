// scripts/check-models.mjs
import Groq from 'groq-sdk';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env.local' });

async function checkModelsDaily() {
  console.log('🔍 Monthly Groq Model Health Check');
  console.log('=====================================');
  console.log('Timestamp:', new Date().toISOString());
  console.log('');
  
  try {
    if (!process.env.GROQ_API_KEY) {
      throw new Error('GROQ_API_KEY environment variable not found');
    }

    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
    
    // Get current available models
    console.log('📋 Fetching available models from Groq...');
    const modelsResponse = await groq.models.list();
    const availableModels = modelsResponse.data.map(m => m.id);
    
    console.log(`Found ${availableModels.length} available models:`);
    availableModels.forEach(model => console.log(`  ✅ ${model}`));
    console.log('');
    
    // Check our configured models
    const ourModels = [
      { name: 'llama-3.3-70b-versatile', purpose: 'Main conversation model' },
      { name: 'llama-3.1-8b-instant', purpose: 'Quick tasks model' }
    ];
    
    console.log('🔧 Testing our configured models:');
    let hasIssues = false;
    const results = [];
    
    for (const modelConfig of ourModels) {
      const { name: model, purpose } = modelConfig;
      console.log(`\nTesting: ${model} (${purpose})`);
      
      if (!availableModels.includes(model)) {
        console.log(`  ❌ NOT AVAILABLE - Model may be deprecated or renamed`);
        results.push({ model, purpose, status: 'NOT_AVAILABLE', error: 'Model not in available models list' });
        hasIssues = true;
        continue;
      }

      try {
        const startTime = Date.now();
        await groq.chat.completions.create({
          messages: [{ role: 'user', content: 'test' }],
          model: model,
          max_tokens: 5
        });
        const responseTime = Date.now() - startTime;
        
        console.log(`  ✅ WORKING (${responseTime}ms response time)`);
        results.push({ model, purpose, status: 'WORKING', responseTime });
        
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.log(`  ❌ FAILING - Available but not responding: ${errorMessage}`);
        results.push({ model, purpose, status: 'FAILING', error: errorMessage });
        hasIssues = true;
      }
    }
    
    console.log('\n📊 SUMMARY');
    console.log('===========');
    
    if (hasIssues) {
      console.log('🚨 ISSUES DETECTED!');
      console.log('');
      
      results.forEach(result => {
        if (result.status !== 'WORKING') {
          console.log(`❌ ${result.model} (${result.purpose}): ${result.status}`);
          if (result.error) {
            console.log(`   Error: ${result.error}`);
          }
        }
      });
      
      console.log('');
      console.log('🛠️  RECOMMENDED ACTIONS:');
      console.log('1. Check Groq Console: https://console.groq.com');
      console.log('2. Review deprecation notices in Groq documentation');
      console.log('3. Update lib/model-config.ts with new model names if needed');
      console.log('4. Test your app locally: npm run test-models');
      console.log('5. Commit and deploy any necessary changes');
      
      process.exit(1);
    } else {
      console.log('✅ ALL MODELS WORKING CORRECTLY!');
      console.log('');
      
      results.forEach(result => {
        console.log(`✅ ${result.model} (${result.purpose}): ${result.responseTime}ms`);
      });
      
      console.log('');
      console.log('🎉 No action required - all systems operational');
      process.exit(0);
    }
    
  } catch (error) {
    console.log('');
    console.log('💥 HEALTH CHECK FAILED');
    console.log('======================');
    
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error(`Error: ${errorMessage}`);
    
    if (error instanceof Error && error.stack) {
      console.error('Stack trace:', error.stack);
    }
    
    console.log('');
    console.log('🛠️  POSSIBLE SOLUTIONS:');
    console.log('1. Verify GROQ_API_KEY is set correctly');
    console.log('2. Check network connectivity');
    console.log('3. Ensure Groq service is operational');
    console.log('4. Review API key permissions and quotas');
    
    process.exit(1);
  }
}

checkModelsDaily();