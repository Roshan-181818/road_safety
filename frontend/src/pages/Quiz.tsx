import React, { useState, useEffect } from 'react';
import { BookOpen, CheckCircle, XCircle, ChevronRight, Languages, Loader2, Trophy } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';

type Language = 'en' | 'ml';

interface Question {
    q: string;
    options: string[];
    correct: number;
}

const Quiz: React.FC = () => {
    const [lang, setLang] = useState<Language>('en');
    const [questions, setQuestions] = useState<Question[]>([]);
    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [score, setScore] = useState(0);
    const [showResult, setShowResult] = useState(false);
    const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchQuiz = async () => {
            setLoading(true);
            try {
                const response = await api.get('/localization/quiz', { params: { lang } });
                setQuestions(response.data);
                resetStates();
            } catch (error) {
                console.error("Error fetching quiz:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchQuiz();
    }, [lang]);

    const resetStates = () => {
        setCurrentQuestion(0);
        setScore(0);
        setShowResult(false);
        setSelectedAnswer(null);
    };

    const handleAnswer = (idx: number) => {
        if (selectedAnswer !== null || !questions[currentQuestion]) return;
        setSelectedAnswer(idx);
        if (idx === questions[currentQuestion].correct) {
            setScore(prev => prev + 1);
        }
    };

    const nextQuestion = async () => {
        setSelectedAnswer(null);
        if (currentQuestion + 1 < questions.length) {
            setCurrentQuestion(currentQuestion + 1);
        } else {
            // Finalize quiz
            setShowResult(true);
            try {
                // Award points for completion
                await api.post('/gamification/award', {
                    reason: 'QUIZ_COMPLETION',
                    points: score * 10
                });
                window.dispatchEvent(new Event('refresh-user'));
            } catch (error) {
                console.error("Score submission error:", error);
            }
        }
    };

    const resetQuiz = () => {
        resetStates();
    };

    if (loading && questions.length === 0) {
        return (
            <div className="h-full w-full flex items-center justify-center py-20">
                <Loader2 className="animate-spin text-bharat-green w-12 h-12" />
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto py-8">
            <div className="flex justify-between items-center mb-10">
                <div className="flex items-center gap-3">
                    <div className="bg-bharat-green p-2 rounded-xl text-white">
                        <BookOpen size={24} />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-800">Road Rules Quiz</h2>
                </div>

                <button
                    onClick={() => setLang(lang === 'en' ? 'ml' : 'en')}
                    className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-600 hover:border-bharat-green transition-all"
                >
                    <Languages size={18} />
                    {lang === 'en' ? 'മലയാളം' : 'English'}
                </button>
            </div>

            {!showResult && questions[currentQuestion] ? (
                <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl space-y-8">
                    <div className="flex justify-between items-center">
                        <span className="bg-slate-100 px-4 py-1 rounded-full text-xs font-bold text-slate-500 uppercase tracking-widest">
                            Question {currentQuestion + 1} of {questions.length}
                        </span>
                        <span className="text-bharat-green font-bold text-sm">Karma Points: +10 per correct</span>
                    </div>

                    <h3 className="text-xl md:text-2xl font-bold text-slate-800 leading-tight">
                        {questions[currentQuestion].q}
                    </h3>

                    <div className="space-y-3">
                        {questions[currentQuestion].options.map((opt, i) => {
                            const isCorrect = i === questions[currentQuestion].correct;
                            const isSelected = selectedAnswer === i;

                            let style = "border-slate-100 bg-slate-50 text-slate-700 hover:border-slate-300";
                            if (selectedAnswer !== null) {
                                if (isCorrect) style = "border-green-500 bg-green-50 text-green-700 ring-2 ring-green-100";
                                else if (isSelected) style = "border-red-500 bg-red-50 text-red-700 ring-2 ring-red-100";
                                else style = "opacity-50 border-slate-100 bg-slate-50 text-slate-400 font-normal";
                            }

                            return (
                                <button
                                    key={i}
                                    disabled={selectedAnswer !== null}
                                    onClick={() => handleAnswer(i)}
                                    className={`w-full p-5 rounded-2xl border-2 text-left font-semibold transition-all flex justify-between items-center ${style}`}
                                >
                                    {opt}
                                    {selectedAnswer !== null && isCorrect && <CheckCircle size={20} className="text-green-600" />}
                                    {selectedAnswer !== null && isSelected && !isCorrect && <XCircle size={20} className="text-red-600" />}
                                </button>
                            );
                        })}
                    </div>

                    {selectedAnswer !== null && (
                        <motion.button
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            onClick={nextQuestion}
                            className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold flex items-center justify-center gap-2 group"
                        >
                            Next Question <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
                        </motion.button>
                    )}
                </div>
            ) : showResult ? (
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-white p-12 rounded-[3.5rem] border border-slate-100 shadow-2xl text-center"
                >
                    <div className="mb-6 relative inline-block">
                        <div className="w-40 h-40 rounded-full bg-green-50 border-4 border-green-100 flex items-center justify-center mx-auto">
                            <div>
                                <span className="text-5xl font-black text-bharat-green">{score}</span>
                                <span className="text-xl font-bold text-slate-400">/{questions.length}</span>
                            </div>
                        </div>
                        <Trophy className="absolute -top-4 -right-4 w-12 h-12 text-bharat-yellow rotate-12 drop-shadow-md" />
                    </div>

                    <h3 className="text-3xl font-bold text-slate-800">Excellent Work!</h3>
                    <p className="text-slate-500 mt-2">You've earned <span className="text-bharat-green font-bold">+{score * 10} Karma points</span> for your road safety knowledge.</p>

                    <div className="mt-10 flex gap-4">
                        <button onClick={resetQuiz} className="flex-1 py-4 bg-slate-100 rounded-2xl font-bold text-slate-600 hover:bg-slate-200 transition-all">Try Again</button>
                        <button onClick={() => window.location.href = '/'} className="flex-1 py-4 bg-bharat-green text-white rounded-2xl font-bold shadow-lg shadow-green-900/10">Back to Home</button>
                    </div>
                </motion.div>
            ) : null}
        </div>
    );
};

export default Quiz;
