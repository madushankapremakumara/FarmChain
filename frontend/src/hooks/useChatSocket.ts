// frontend/src/hooks/useChatSocket.ts
import { useEffect, useRef, useCallback } from 'react';

export const useChatSocket = (
  requestId: number | null, 
  onMessageReceived: (msg: any) => void
) => {
  const socketRef = useRef<WebSocket | null>(null);
  const callbackRef = useRef(onMessageReceived);

  useEffect(() => {
    callbackRef.current = onMessageReceived;
  }, [onMessageReceived]);

  useEffect(() => {
    if (!requestId) return;

    // 1. Get the token from localStorage
    const token = localStorage.getItem('accessToken');
    
    if (!token) {
      console.error("No access token found. Cannot connect to WebSocket.");
      return;
    }

    // 2. Append token to the WebSocket URL
    const wsUrl = `ws://localhost:8000/ws/chat/requests/${requestId}/?token=${token}`;
    
    socketRef.current = new WebSocket(wsUrl);

    socketRef.current.onopen = () => {
      console.log("✅ WebSocket Connected");
    };

    socketRef.current.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log("📩 Message Received:", data);
        
        // Handle error messages
        if (data.type === 'error') {
          callbackRef.current(data);
          return;
        }
        
        // Map backend WS payload to frontend Message interface
        const formattedMsg: any = {
          id: data.id,
          content: data.message, // Backend sends 'message', frontend expects 'content'
          sender: data.sender_id,
          sender_name: data.sender_name,
          timestamp: data.timestamp,
          message_type: data.message_type || 'text',
          images: data.images || [],
          // Final price fields
          final_price_amount: data.final_price_amount,
          quantity: data.quantity,
          final_price_status: data.final_price_status,
          payment_tracking_id: data.payment_tracking_id,
          payment_status: data.payment_status,
        };
        
        callbackRef.current(formattedMsg);
      } catch (err) {
        console.error("Error parsing WS message", err);
      }
    };

    socketRef.current.onerror = (err) => {
      console.error("❌ WebSocket Error:", err);
    };

    socketRef.current.onclose = (event: CloseEvent) => {
      if (event && event.code === 4003) {
        console.error("❌ WebSocket access denied (4003)");
        // Surface error via onMessageReceived callback for UI handling
        try {
          callbackRef.current({ type: 'error', message: 'Access denied. You are not an approved participant.' });
        } catch (e) {
          console.error('Error invoking error callback', e);
        }
      } else if (event && event.wasClean) {
        console.log("✅ WebSocket disconnected cleanly");
      } else {
        console.warn("⚠️ WebSocket connection closed unexpectedly", event?.code);
      }
    };

    return () => {
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, [requestId]);

  const sendMessage = useCallback((content: string, messageType: 'text' | 'image' = 'text', imageData?: string, filename?: string) => {
    console.log("📡 Socket Ready State:", socketRef.current?.readyState); // 1 = OPEN
    
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      const payload: any = { content, message_type: messageType };
      
      if (imageData && filename) {
        payload.image = imageData;
        payload.filename = filename;
      }
      
      const jsonString = JSON.stringify(payload);
      console.log("📤 Sending Payload:", jsonString);
      socketRef.current.send(jsonString);
    } else {
      console.warn("⚠️ Socket not open. Current State:", socketRef.current?.readyState);
    }
  }, []);

  return { sendMessage };
};