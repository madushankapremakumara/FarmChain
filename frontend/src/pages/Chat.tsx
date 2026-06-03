import { useEffect, useState, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import Alert from '../components/Alert';
import { ChatService, ContactRequest, Message, normalizePaginatedOrArray, ChatImage } from '../services/api';
// 1. Import the hook
import { useChatSocket } from '../hooks/useChatSocket';
import Compressor from 'compressorjs';

export default function Chat() {
  const { user } = useAuth();
  const { t } = useLanguage();
  
  const [contacts, setContacts] = useState<ContactRequest[]>([]);
  const [selectedContact, setSelectedContact] = useState<ContactRequest | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [showFinalPriceModal, setShowFinalPriceModal] = useState(false);
  const [finalPriceAmount, setFinalPriceAmount] = useState('');
  const [finalPriceQuantity, setFinalPriceQuantity] = useState('');
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 2. Initialize the Socket Hook
  // This automatically connects when selectedContact changes and listens for new messages
  const { sendMessage } = useChatSocket(
    selectedContact?.id || null, 
    (incomingMsg: any) => {
      // Handle incoming real-time message
      console.log("📩 Processing incoming message:", incomingMsg);
      
      // Handle error messages from socket
      if (incomingMsg.type === 'error') {
        setAlert({ type: 'error', message: incomingMsg.message || 'WebSocket error' });
        return;
      }
      
      setMessages((prev) => {
        // Prevent duplicates if the sender also receives their own broadcast
        if (prev.some(m => m.id === incomingMsg.id)) {
          console.log("⚠️ Duplicate message detected, skipping");
          return prev;
        }
        
        // Map backend WS payload to frontend Message interface
        const formattedMsg: Message = {
          id: incomingMsg.id,
          content: incomingMsg.content || incomingMsg.message,
          sender: incomingMsg.sender || incomingMsg.sender_id,
          timestamp: incomingMsg.timestamp,
          images: incomingMsg.images || [],
          message_type: incomingMsg.message_type || 'text',
          final_price_amount: incomingMsg.final_price_amount,
          quantity: incomingMsg.quantity,
          final_price_status: incomingMsg.final_price_status,
          payment_tracking_id: incomingMsg.payment_tracking_id,
          payment_status: incomingMsg.payment_status,
        };
        
        console.log("✅ Adding message to state:", formattedMsg);
        return [...prev, formattedMsg];
      });
      scrollToBottom();
    }
  );

  // 3. Fetch Contacts
  const fetchContacts = useCallback(async () => {
    if (!user) return;
    try {
      const data = await ChatService.getContactRequests();
      setContacts(normalizePaginatedOrArray(data));
    } catch (error) {
      console.error("Failed to fetch contacts", error);
      setAlert({ type: 'error', message: 'Failed to load contacts.' });
    }
  }, [user]);

  // 4. Initial Load
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await fetchContacts();
      setIsLoading(false);
    };
    loadData();
  }, [fetchContacts]);

  // 5. Fetch History when Contact Selected
  useEffect(() => {
    let isMounted = true;

    const fetchMessages = async () => {
      if (!selectedContact) return;
      try {
        const data = await ChatService.getMessages(selectedContact.id);
        if (isMounted) {
          setMessages(Array.isArray(data) ? data : (data.results || []));
          scrollToBottom();
        }
      } catch (error) {
        console.error("Failed to fetch messages", error);
      }
    };

    fetchMessages();

    return () => {
      isMounted = false;
    };
  }, [selectedContact]);

  // 6. Auto-Scroll
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Send Message via Socket (supports text and images)
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    
    console.log("🚀 Handle Send Triggered");
    console.log("Message:", newMessage);
    console.log("Selected Contact ID:", selectedContact?.id);

    if (!newMessage.trim() || !selectedContact) {
      console.warn("⚠️ Message empty or no contact selected");
      return;
    }

    try {
      // Send via WebSocket as text message
      sendMessage(newMessage);
      console.log("✅ Message sent to socket function");
      
      setNewMessage('');
    } catch (error) {
      console.error("❌ Error sending message", error);
      setAlert({ type: 'error', message: 'Failed to send message.' });
    }
  };

  // Handle image upload and send via WebSocket
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedContact) return;

    setIsUploadingImage(true);
    try {
      // Compress image using compressorjs
      const compressedFile = await new Promise<File>((resolve, reject) => {
        new Compressor(file, {
          quality: 0.85,
          maxWidth: 1920,
          maxHeight: 1920,
          convertSize: 1000000, // Images larger than 1MB will be compressed
          success(result) {
            resolve(result);
          },
          error(err) {
            reject(err);
          },
        });
      });

      // Convert to base64
      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64Data = event.target?.result as string;
        
<<<<<<< HEAD
        // Send via WebSocket using the hook
        sendMessage('', 'image', base64Data, compressedFile.name);
        console.log("✅ Image sent via WebSocket");
        
        setAlert({ type: 'success', message: 'Image sent!' });
        
        // Refresh messages after short delay to ensure persistence
        setTimeout(async () => {
          if (selectedContact) {
            const data = await ChatService.getMessages(selectedContact.id);
            setMessages(Array.isArray(data) ? data : (data.results || []));
            scrollToBottom();
          }
        }, 500);
      };
      
      reader.readAsDataURL(compressedFile);
=======
        // Send via WebSocket with image data
        const wsUrl = `ws://localhost:8000/ws/chat/requests/${selectedContact.id}/?token=${localStorage.getItem('accessToken')}`;
        const ws = new WebSocket(wsUrl);
        
        ws.onopen = () => {
          ws.send(JSON.stringify({
            content: '',
            image: base64Data,
            filename: compressedFile.name,
            message_type: 'image'
          }));
          ws.close();
        };
        
        ws.onerror = (err) => {
          console.error("WebSocket error:", err);
          setAlert({ type: 'error', message: 'Failed to send image.' });
        };
      };
      
      reader.readAsDataURL(compressedFile);
      setAlert({ type: 'success', message: 'Image sent!' });
      
      // Refresh messages after short delay
      setTimeout(async () => {
        if (selectedContact) {
          const data = await ChatService.getMessages(selectedContact.id);
          setMessages(Array.isArray(data) ? data : (data.results || []));
          scrollToBottom();
        }
      }, 500);
>>>>>>> main
    } catch (error) {
      console.error("❌ Error uploading image", error);
      setAlert({ type: 'error', message: 'Failed to upload image.' });
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Handle final price offer (farmer only)
  const handleSendFinalPriceOffer = async () => {
    if (!selectedContact || !finalPriceAmount || !finalPriceQuantity) return;

    try {
      await ChatService.sendFinalPriceOffer(
        selectedContact.id,
        parseFloat(finalPriceAmount),
        parseFloat(finalPriceQuantity)
      );
      setAlert({ type: 'success', message: 'Final price offer sent!' });
      setShowFinalPriceModal(false);
      setFinalPriceAmount('');
      setFinalPriceQuantity('');
      
      // Refresh messages
      const data = await ChatService.getMessages(selectedContact.id);
      setMessages(Array.isArray(data) ? data : (data.results || []));
      scrollToBottom();
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to send final price offer.' });
    }
  };

  // Handle response to final price offer (buyer only)
  const handleRespondToFinalPrice = async (messageId: number, action: 'accepted' | 'declined') => {
    try {
      const updatedMessage = await ChatService.respondToFinalPrice(messageId, action);
      
      if (action === 'accepted') {
        setAlert({ type: 'success', message: 'Offer accepted! Proceeding to payment...' });
        // Automatically open payment portal
        await handleProcessPayment(updatedMessage.id);
      } else {
        setAlert({ type: 'success', message: 'Offer declined.' });
      }
      
      // Refresh messages
      if (selectedContact) {
        const data = await ChatService.getMessages(selectedContact.id);
        setMessages(Array.isArray(data) ? data : (data.results || []));
        scrollToBottom();
      }
    } catch (error) {
      setAlert({ type: 'error', message: `Failed to ${action} offer.` });
    }
  };

  // Handle payment processing
  const handleProcessPayment = async (messageId: number) => {
    try {
      // Show mock payment portal (in real app, this would redirect to payment gateway)
      const confirmPayment = window.confirm(
        'Mock Payment Portal\n\nClick OK to simulate successful payment.\nClick Cancel to simulate failed payment.'
      );
      
      if (confirmPayment) {
        const result = await ChatService.processPayment(messageId);
        setAlert({ 
          type: 'success', 
          message: `Payment successful! Sale ID: ${result.sale_id}, Tracking: ${result.tracking_id}` 
        });
        
        // After payment, chat is deleted - refresh contacts
        await fetchContacts();
        setSelectedContact(null);
        setMessages([]);
      } else {
        setAlert({ type: 'error', message: 'Payment failed.' });
      }
    } catch (error) {
      setAlert({ type: 'error', message: 'Payment processing failed.' });
    }
  };

  // 8. Respond to Request (Approve/Decline)
  const handleRespond = async (requestId: number, status: 'approved' | 'declined') => {
    try {
      await ChatService.respondToRequest(requestId, status);
      setAlert({ type: 'success', message: `Request ${status}.` });
      
      await fetchContacts(); 
      
      if (selectedContact && selectedContact.id === requestId) {
        setSelectedContact(prev => prev ? { ...prev, status } : null);
      }
    } catch (error) {
      setAlert({ type: 'error', message: `Failed to ${status} request.` });
    }
  };

  // Helpers
  const getContactName = (contact: ContactRequest) => {
    if (!user) return '';
    return user.id === contact.buyer ? contact.farmer_name : contact.buyer_name;
  };

  const canChat = (contact: ContactRequest) => contact.status === 'approved';

  if (isLoading) {
    return <div className="page-container text-center py-12">Loading Chat...</div>;
  }

  const hasPendingRequests = user?.role === 'farmer' && contacts.some(c => c.status === 'pending');

  return (
    <div className="page-container">
      {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}
      
      <div className="flex justify-between items-center mb-6">
        <h1 className="section-title mb-0">{t('chat')}</h1>
        <button onClick={fetchContacts} className="btn-outline text-sm">
          🔄 Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Contacts List */}
        <div className="lg:col-span-1">
          <div className="card p-0 overflow-hidden">
            <div className="p-4 border-b bg-gray-50 flex justify-between items-center">
              <h2 className="font-semibold text-gray-900">{t('messages')}</h2>
            </div>
            <div className="divide-y max-h-[60vh] overflow-y-auto">
              {contacts.length > 0 ? (
                contacts.map((contact) => (
                  <button
                    key={contact.id}
                    onClick={() => setSelectedContact(contact)}
                    className={`w-full p-4 text-left hover:bg-gray-50 transition-colors ${
                      selectedContact?.id === contact.id ? 'bg-green-50' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-semibold text-gray-900">{getContactName(contact)}</h3>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        contact.status === 'approved' ? 'bg-green-100 text-green-800' :
                        contact.status === 'declined' ? 'bg-red-100 text-red-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {contact.status.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 truncate">
                      {contact.listing_crop}
                    </p>
                  </button>
                ))
              ) : (
                <div className="p-4 text-center text-gray-500 text-sm">
                  No contacts yet.
                </div>
              )}
            </div>
          </div>

          {/* Pending Requests Section */}
          {hasPendingRequests && (
            <div className="card mt-4">
              <h2 className="font-semibold text-gray-900 mb-3">{t('pendingRequests')}</h2>
              <div className="space-y-2">
                {contacts.filter(c => c.status === 'pending').map(req => (
                  <div key={req.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-sm">{req.buyer_name}</p>
                      <p className="text-xs text-gray-500">Interested in: {req.listing_crop}</p>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => handleRespond(req.id, 'approved')}
                        className="btn-primary text-xs py-1 px-3"
                      >
                        {t('approveContact')}
                      </button>
                      <button 
                        onClick={() => handleRespond(req.id, 'declined')}
                        className="bg-gray-200 hover:bg-gray-300 text-gray-700 text-xs py-1 px-3 rounded-lg"
                      >
                        {t('declineContact')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Chat Area */}
        <div className="lg:col-span-2">
          {selectedContact ? (
            <div className="card flex flex-col h-[70vh]">
              {/* Chat Header */}
              <div className="border-b pb-4 mb-4">
                <h2 className="font-semibold text-lg text-gray-900">{getContactName(selectedContact)}</h2>
                <p className="text-sm text-gray-600 capitalize">
                  Listing: {selectedContact.listing_crop}
                </p>
                {canChat(selectedContact) && (
                  <p className="text-xs text-green-600 mt-1">
                    ✓ {t('contactApproved')}
                  </p>
                )}
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto mb-4 space-y-3 pr-2">
                {messages.length > 0 ? (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.sender === user?.id ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[70%] px-4 py-2 rounded-lg ${
                          msg.sender === user?.id
                            ? 'bg-primary text-white'
                            : 'bg-gray-100 text-gray-900'
                        }`}
                      >
                        {/* Render images if present */}
                        {msg.images && msg.images.length > 0 && (
                          <div className="space-y-2 mb-2">
                            {msg.images.map((img) => (
                              <div key={img.id}>
                                <a href={img.image_url} target="_blank" rel="noopener noreferrer">
                                  <img 
                                    src={img.image_url} 
                                    alt={img.original_filename || 'Chat image'}
                                    className="max-w-full h-auto rounded-lg max-h-64 object-contain"
                                  />
                                </a>
                                <p className="text-xs text-gray-500 mt-1">
                                  {img.original_filename} ({Math.round(img.file_size / 1024)}KB)
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                        
                        {/* Render text content */}
                        {msg.content && <p className="text-sm">{msg.content}</p>}
                        
                        {/* Render final price offer UI */}
                        {msg.message_type === 'final_price' && (
                          <div className="mt-2 p-3 bg-white bg-opacity-20 rounded-lg border border-white border-opacity-30">
                            <p className="font-semibold text-sm">Final Price Offer</p>
                            <p className="text-sm">
                              {msg.quantity}kg @ LKR {msg.final_price_amount}/kg
                            </p>
                            <p className="text-xs text-gray-200 mt-1">
                              Total: LKR {(Number(msg.final_price_amount) || 0) * (Number(msg.quantity) || 0)}
                            </p>
                            
                            {/* Accept/Decline buttons for buyer */}
                            {msg.final_price_status === 'pending' && user?.role === 'buyer' && (
                              <div className="flex gap-2 mt-3">
                                <button
                                  onClick={() => handleRespondToFinalPrice(msg.id, 'accepted')}
                                  className="flex-1 bg-green-500 hover:bg-green-600 text-white text-xs py-2 px-3 rounded-lg"
                                >
                                  ✓ Accept
                                </button>
                                <button
                                  onClick={() => handleRespondToFinalPrice(msg.id, 'declined')}
                                  className="flex-1 bg-red-500 hover:bg-red-600 text-white text-xs py-2 px-3 rounded-lg"
                                >
                                  ✗ Decline
                                </button>
                              </div>
                            )}
                            
                            {/* Status display */}
                            {msg.final_price_status === 'accepted' && (
                              <div className="mt-2">
                                <p className="text-xs text-green-200">✓ Accepted</p>
                                {msg.payment_status === 'pending' && user?.role === 'buyer' && (
                                  <button
                                    onClick={() => handleProcessPayment(msg.id)}
                                    className="mt-2 w-full bg-yellow-500 hover:bg-yellow-600 text-white text-xs py-2 px-3 rounded-lg"
                                  >
                                    💳 Pay Now
                                  </button>
                                )}
                                {msg.payment_status === 'processing' && (
                                  <p className="text-xs text-yellow-200">⏳ Processing payment...</p>
                                )}
                                {msg.payment_status === 'completed' && (
                                  <p className="text-xs text-green-200">✓ Payment completed</p>
                                )}
                              </div>
                            )}
                            {msg.final_price_status === 'declined' && (
                              <p className="text-xs text-red-200">✗ Declined</p>
                            )}
                          </div>
                        )}
                        
                        <p className={`text-xs mt-1 ${msg.sender === user?.id ? 'text-green-100' : 'text-gray-500'}`}>
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-gray-500 py-8">
                    <p>No messages yet</p>
                    {!canChat(selectedContact) && (
                      <p className="text-xs mt-1">{t('contactHidden')}</p>
                    )}
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              {canChat(selectedContact) ? (
                <div className="flex flex-col gap-2">
                  <form onSubmit={handleSendMessage} className="flex gap-2">
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder={t('typeMessage')}
                      className="input-field flex-1"
                    />
                    <button type="submit" className="btn-primary">
                      {t('send')}
                    </button>
                  </form>
                  
                  {/* Image upload button */}
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                      disabled={isUploadingImage}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploadingImage}
                      className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm flex items-center gap-2"
                    >
                      {isUploadingImage ? '⏳ Uploading...' : '📷 Send Image'}
                    </button>
                    
                    {/* Final price offer button for farmers */}
                    {user?.role === 'farmer' && (
                      <button
                        type="button"
                        onClick={() => setShowFinalPriceModal(true)}
                        className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm"
                      >
                        💰 Send Final Offer
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-center">
                  <p className="text-sm text-yellow-800">
                    {selectedContact.status === 'pending' 
                      ? "Waiting for farmer to approve your request..." 
                      : "This request was declined."}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="card flex items-center justify-center h-[70vh]">
              <div className="text-center text-gray-500">
                <p className="text-6xl mb-4">💬</p>
                <p>Select a conversation to start chatting</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}