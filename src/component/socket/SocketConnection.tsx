/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect } from "react";
import useCurrentUser from "../../hooks/useCurrentUser";
import socket from "../../lib/socket";
import { useAppDispatch } from "../../redux/hooks";
import conversationApi from "../../redux/features/conversation/conversationApi";
import { baseApi } from "../../redux/api/baseApi";
const SocketConnection = () => {
  const user = useCurrentUser();
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (!user) return;

    socket.connect();

    socket.on("connect", () => {
      console.log("Socket client connected", user.id);

      // Join a room named after the user ID
      socket.emit("joinRoom", user.id);

      // Set active users on server
      socket.emit("setActiveUsers", {
        userId: user.id,
        socketId: socket.id,
        userInfo: user,
      });
    });

    // Listen for messages sent to this user
    socket.on("sendMessage", (message) => {
      const conversationId = message.conversationId; // or however you identify it
     console.log(message);
      dispatch(
        baseApi.util.updateQueryData(
          "getMyConversations" as never,
          null as never,
          (draft: any) => {
            const conversation = draft.data.find(
              (c: any) => c.id === conversationId
            );
            if (conversation) {
              // Update the last message and updated timestamp
              conversation.lastMessage = message.message;
              conversation.lastMessageType = message.lastMessageType;
              conversation.updatedAt = new Date().toISOString(); // or from message if included
            }

            if (!conversation) {
              draft.data.unshift({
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
          senderId: message.senderId
        });
      }
    }
  )
);
    });

    return () => {
      socket.off("connect");
      socket.off("sendMessage");
      socket.disconnect();
    };
  }, [user]);

  return null;
};

export default SocketConnection;
