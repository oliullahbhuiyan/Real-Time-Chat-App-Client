/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect } from "react";
import useCurrentUser from "../../hooks/useCurrentUser";
import socket from "../../lib/socket";
import { useAppDispatch } from "../../redux/hooks";
import { baseApi } from "../../redux/api/baseApi";
import { retry } from "@reduxjs/toolkit/query";

const SocketConnection = () => {
  const user = useCurrentUser();
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (!user) return;

    socket.connect();

    socket.on("connect", () => {
      // Notify server of the user ID, server will handle room joining
      socket.emit("joinConversations", user.id);
    });

    // New message received
    socket.on("sendMessage", (message: any) => {
      const conversationId = message.conversationId;

      dispatch(
        baseApi.util.updateQueryData(
          "getMyConversations" as never,
          null as never,
          (draft: any) => {
            const conversation = draft.data.find((c: any) => c.id === conversationId);
            if (conversation) {
              conversation.lastMessage = message.message;
              conversation.lastMessageType = message.lastMessageType;
              conversation.updatedAt = new Date().toISOString();
            } else {
              draft.data.unshift({
                id: conversationId,
                lastMessage: message.message,
                lastMessageType: message.lastMessageType,
                updatedAt: new Date().toISOString(),
              });
            }
          }
        )
      );

      dispatch(
        baseApi.util.updateQueryData(
          "getMyMessagesByConversationId" as never,
          conversationId as never,
          (draft: any) => {
            if (Array.isArray(draft.data)) {
              draft.data.push({
                message: message.message,
                type: message.lastMessageType,
                updatedAt: new Date().toISOString(),
                conversationId: conversationId,
                senderId: message.senderId,
              });
            }
          }
        )
      );
    });

    // Typing indicator
    socket.on("typing", ({ conversationId, senderId,message,typing }) => {
      console.log(`User ${senderId} is typing in conversation ${conversationId} says ${message} and typing=${typing}`);
      // Optional: Dispatch Redux or state update
       dispatch(
        baseApi.util.updateQueryData(
          "getConversationById" as never,
          conversationId as never,
          (draft: any) => {
            if (typing) {
             draft.data.typing=true
            } else {
              draft.data.typing=false
            }
          }
        )
      );

       dispatch(
        baseApi.util.updateQueryData(
          "getMyConversations" as never,
          null as never,
          (draft: any) => {
            const conversation = draft.data.find((c: any) => c.id === conversationId);
            if (conversation) {
              conversation.lastMessage = message.message;
              conversation.lastMessageType = message.lastMessageType;
              conversation.updatedAt = new Date().toISOString();
            } else {
              draft.data.unshift({
                id: conversationId,
                lastMessage: message.message,
                lastMessageType: message.lastMessageType,
                updatedAt: new Date().toISOString(),
              });
            }
          }
        )
      );
    });

    // Missed messages sent on connect
    // socket.on("missedMessages", (messages: any[]) => {
    //   console.log("Received missed messages", messages);
    //   // Optional: push to Redux here if needed
    // });

    socket.on("disconnect", () => {
      socket.emit("userDisconnected", user.id);
    });

    return () => {
      socket.off("connect");
      socket.off("sendMessage");
      socket.off("typing");
      socket.off("missedMessages");
      socket.disconnect();
    };
  }, [dispatch, user]);

  return null;
};

export default SocketConnection;
