import React, { useState, useRef } from 'react';
import { Upload, Camera, Leaf, Sparkles, Info, AlertTriangle } from 'lucide-react';
import { Card } from './components/ui/card';
import { Button } from './components/ui/button';
import { Badge } from './components/ui/badge';

// Define the shape of the data we expect from AI
interface AnalysisResult {
  plantName: string;
  scientificName: string;
  health: string;
  recommendations: string[];
  soilType: string;
  waterNeeds: string;
  growthStage: string;
  environmentalImpact: string;
}

export default function App() {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
        setAnalysis(null);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const analyzeImage = async () => {
    if (!selectedImage) return;

    setIsAnalyzing(true);
    setError(null);
    
    try {
      const apiKey = import.meta.env.VITE_OPENAI_API_KEY;
      if (!apiKey) {
        throw new Error("API Key not found. Please check your .env file.");
      }

      // --- CONFIGURATION FOR GROQ ---
      const API_URL = "https://api.groq.com/openai/v1/chat/completions";
      
      // FIXED: Updated to the currently active Llama 4 model
      // Old models (3.2 preview) are deprecated.
      const MODEL = "meta-llama/llama-4-scout-17b-16e-instruct"; 
      // ------------------------------

      const prompt = `
        Analyze this plant image. Identify the plant and assess its health.
        Return ONLY valid JSON. Do not include markdown formatting (like \`\`\`json).
        
        Required JSON Structure:
        {
          "plantName": "Common Name",
          "scientificName": "Scientific Name",
          "health": "Health Status (Healthy/Sick/Pests)",
          "recommendations": ["Tip 1", "Tip 2", "Tip 3"],
          "soilType": "Ideal soil type",
          "waterNeeds": "Watering frequency",
          "growthStage": "Estimated growth stage",
          "environmentalImpact": "Brief note on eco-benefit"
        }
      `;

      // Make the API Call
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: MODEL,
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: prompt },
                { type: "image_url", image_url: { url: selectedImage } }
              ]
            }
          ],
          // Groq Llama 4 supports JSON mode
          response_format: { type: "json_object" } 
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || "API Request Failed");
      }

      const data = await response.json();
      const content = data.choices[0].message.content;
      
      // Parse JSON
      const parsedData: AnalysisResult = JSON.parse(content);
      setAnalysis(parsedData);

    } catch (err) {
      console.error("Analysis failed:", err);
      setError(err instanceof Error ? err.message : "Failed to analyze image.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const resetAnalysis = () => {
    setSelectedImage(null);
    setAnalysis(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-secondary/30 to-accent/20 font-sans text-slate-800">
      <header className="border-b border-border bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary rounded-lg">
              <Leaf className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-primary font-bold text-xl">Farmer's Guide</h1>
              <p className="text-sm text-muted-foreground">AI-Powered Plant Analysis</p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-5xl">
        {!selectedImage ? (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <Card className="overflow-hidden border-2 border-primary/20 bg-white">
              <div className="grid md:grid-cols-2 gap-0">
                <div className="p-8 flex flex-col justify-center space-y-6">
                  <div className="inline-flex items-center gap-2 text-primary bg-primary/10 px-3 py-1 rounded-full w-fit">
                    <Sparkles className="w-4 h-4" />
                    <span className="text-sm font-medium">AI-Powered Analysis</span>
                  </div>
                  <h2 className="text-4xl font-bold text-primary leading-tight">Grow Smarter with AI</h2>
                  <p className="text-muted-foreground text-lg leading-relaxed">
                    Upload a photo of your plants and get instant insights about their health, 
                    care requirements, and environmental impact.
                  </p>
                  
                  <div className="flex flex-wrap gap-4 pt-4">
                    <Button 
                      onClick={() => fileInputRef.current?.click()}
                      className="bg-primary hover:bg-primary/90 text-white px-8 py-6 text-lg shadow-lg shadow-primary/20 transition-all hover:-translate-y-1"
                    >
                      <Upload className="w-5 h-5 mr-2" />
                      Upload Photo
                    </Button>
                    <Button 
                      variant="outline"
                      className="border-primary/30 text-primary hover:bg-secondary px-8 py-6 text-lg"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Camera className="w-5 h-5 mr-2" />
                      Take Photo
                    </Button>
                  </div>
                </div>
                
                <div className="relative h-72 md:h-auto overflow-hidden">
                  <img 
                    src="https://images.unsplash.com/photo-1560493676-04071c5f467b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxhZ3JpY3VsdHVyZSUyMGZhcm18ZW58MXx8fHwxNzY3MzM0MjUxfDA&ixlib=rb-4.1.0&q=80&w=1080"
                    alt="Farm field"
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-l from-transparent to-black/5" />
                </div>
              </div>
            </Card>

            <div className="grid md:grid-cols-3 gap-6">
              {[
                { icon: Leaf, title: "Plant Health", desc: "Real-time disease detection and health assessment." },
                { icon: Sparkles, title: "Smart Tips", desc: "Personalized care schedules for watering and feeding." },
                { icon: Info, title: "Eco Impact", desc: "Understand the environmental footprint of your crops." }
              ].map((feature, idx) => (
                <Card key={idx} className="p-6 border-primary/10 hover:border-primary/30 transition-all hover:shadow-lg bg-white group">
                  <div className="w-12 h-12 bg-primary/10 group-hover:bg-primary/20 rounded-full flex items-center justify-center mb-4 transition-colors">
                    <feature.icon className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-xl font-semibold text-primary mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.desc}</p>
                </Card>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
            <Card className="overflow-hidden border-2 border-primary/20 shadow-xl bg-white">
              <div className="grid md:grid-cols-2 gap-0 min-h-[500px]">
                <div className="relative bg-muted/30 flex items-center justify-center p-6 border-b md:border-b-0 md:border-r border-border">
                  <img 
                    src={selectedImage}
                    alt="Uploaded plant"
                    className="w-full h-full object-contain max-h-[500px] rounded-lg shadow-sm"
                  />
                </div>

                <div className="p-8 flex flex-col bg-white overflow-hidden relative">
                  {!analysis && !isAnalyzing && !error && (
                    <div className="flex flex-col items-center justify-center h-full text-center space-y-6">
                      <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center animate-pulse">
                        <Sparkles className="w-10 h-10 text-primary" />
                      </div>
                      <div>
                        <h3 className="text-2xl font-bold text-primary mb-2">Ready to Analyze</h3>
                        <p className="text-muted-foreground max-w-xs mx-auto">
                          Click below to scan plant health.
                        </p>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs">
                        <Button 
                          onClick={analyzeImage}
                          className="flex-1 bg-primary hover:bg-primary/90 text-white shadow-md"
                        >
                          <Sparkles className="w-4 h-4 mr-2" />
                          Analyze Image
                        </Button>
                        <Button 
                          variant="outline"
                          onClick={resetAnalysis}
                          className="border-primary/30 text-primary"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}

                  {isAnalyzing && (
                    <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
                      <div className="relative">
                        <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                        <Leaf className="w-6 h-6 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                      </div>
                      <div>
                        <h3 className="text-xl font-semibold text-primary mb-2">Analyzing...</h3>
                        <p className="text-muted-foreground">Identifying plant species and health status</p>
                      </div>
                    </div>
                  )}

                  {error && (
                    <div className="flex flex-col items-center justify-center h-full text-center space-y-4 text-destructive">
                      <AlertTriangle className="w-12 h-12" />
                      <div>
                        <h3 className="text-lg font-bold">Analysis Failed</h3>
                        <p className="text-sm text-muted-foreground max-w-xs mx-auto mb-4">{error}</p>
                        <Button onClick={resetAnalysis} variant="outline">Try Again</Button>
                      </div>
                    </div>
                  )}

                  {analysis && (
                    <div className="space-y-6 h-full overflow-y-auto pr-2 custom-scrollbar">
                      <div className="flex items-start justify-between pb-4 border-b border-border">
                        <div>
                          <h3 className="text-3xl font-bold text-primary">{analysis.plantName}</h3>
                          <p className="text-muted-foreground italic font-medium">{analysis.scientificName}</p>
                        </div>
                        <Badge className={`${
                          analysis.health.toLowerCase().includes('healthy') 
                            ? 'bg-green-100 text-green-700 border-green-200' 
                            : 'bg-yellow-100 text-yellow-700 border-yellow-200'
                          } px-4 py-1 text-sm font-semibold shadow-sm`}
                        >
                          {analysis.health}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                         <div className="bg-secondary/50 p-4 rounded-xl border border-primary/5">
                           <span className="text-xs text-muted-foreground uppercase tracking-wider font-bold">Stage</span>
                           <p className="font-medium text-foreground mt-1">{analysis.growthStage}</p>
                         </div>
                         <div className="bg-secondary/50 p-4 rounded-xl border border-primary/5">
                           <span className="text-xs text-muted-foreground uppercase tracking-wider font-bold">Soil</span>
                           <p className="font-medium text-foreground mt-1">{analysis.soilType}</p>
                         </div>
                      </div>

                      <div>
                        <h4 className="text-primary font-bold mb-3 flex items-center gap-2">
                          <Sparkles className="w-5 h-5" />
                          Expert Recommendations
                        </h4>
                        <ul className="space-y-2">
                          {analysis.recommendations.map((rec, index) => (
                            <li key={index} className="text-sm flex items-start gap-3 bg-white border border-gray-100 p-3 rounded-lg shadow-sm">
                              <span className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0"></span>
                              <span className="text-gray-700">{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="bg-green-50 rounded-xl p-4 border border-green-100 flex gap-4">
                        <div className="bg-white p-2 rounded-full h-fit shadow-sm">
                           <Info className="w-5 h-5 text-green-600" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-green-800 mb-1">Environmental Impact</p>
                          <p className="text-sm text-green-700 leading-relaxed">{analysis.environmentalImpact}</p>
                        </div>
                      </div>

                      <Button 
                        onClick={resetAnalysis}
                        variant="outline"
                        className="w-full border-primary/30 text-primary hover:bg-secondary mt-4 py-6"
                      >
                        Analyze Another Plant
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
        />
      </main>

      <footer className="border-t border-border bg-white/80 backdrop-blur-sm mt-12">
        <div className="container mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm text-primary font-medium">
              <Leaf className="w-4 h-4" />
              <span>Growing sustainably with technology</span>
            </div>
            <p className="text-sm text-muted-foreground">
              © 2026 Farmer's Guide. Eco-friendly farming solutions.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}