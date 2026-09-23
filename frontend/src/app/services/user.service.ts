import { HttpClient, HttpHeaders } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import User from '../models/user'

export class MessageResponse {
  message: string = ''
}

export class LoginResponse {
  user: User = new User()
  token: string = ''
}

export class RegistrationData {
  username: string = ''
  password: string = ''
  ime: string = ''
  prezime: string = ''
  telefon: string = ''
  email: string = ''
  role: string = 'klijent_fizicko'
  institution?: {
    name: string
    address: string
    city: string
    registrationNumber: string
    taxNumber: string
  }
}

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private http = inject(HttpClient)

  uri = 'http://localhost:4000/user'

  login(username: string, password: string) {
    const data = { username: username, password: password }
    return this.http.post<LoginResponse | null>(`${this.uri}/login`, data)
  }

  adminLogin(username: string, password: string) {
    return this.http.post<LoginResponse | null>(`${this.uri}/admin-login`, { username, password })
  }

  requestPasswordReset(identifier: string) {
    return this.http.post<MessageResponse>(`${this.uri}/password-reset-request`, { identifier })
  }

  resetPassword(token: string, password: string) {
    return this.http.post<MessageResponse>(`${this.uri}/reset-password`, { token, password })
  }

  register(data: RegistrationData, profileImage: File | null) {
    const formData = new FormData()
    formData.append('username', data.username)
    formData.append('password', data.password)
    formData.append('ime', data.ime)
    formData.append('prezime', data.prezime)
    formData.append('telefon', data.telefon)
    formData.append('email', data.email)
    formData.append('role', data.role)

    if (data.institution) {
      formData.append('institution', JSON.stringify(data.institution))
    }

    if (profileImage) {
      formData.append('profileImage', profileImage)
    }

    return this.http.post<MessageResponse>(`${this.uri}/register`, formData)
  }

  getPendingRequests() {
    return this.http.get<User[]>(`${this.uri}/pending`, { headers: this.getAuthHeaders() })
  }

  approveUser(username: string) {
    return this.http.post<MessageResponse>(`${this.uri}/approve`, { username }, { headers: this.getAuthHeaders() })
  }

  rejectUser(username: string) {
    return this.http.post<MessageResponse>(`${this.uri}/reject`, { username }, { headers: this.getAuthHeaders() })
  }

  getUsers() {
    return this.http.get<User[]>(`${this.uri}/all`, { headers: this.getAuthHeaders() })
  }

  deleteUser(username: string) {
    return this.http.post<MessageResponse>(`${this.uri}/delete`, { username }, { headers: this.getAuthHeaders() })
  }

  updateUserByAdmin(userId: string, firstName: string, lastName: string, phone: string, email: string) {
    return this.http.put<User>(`${this.uri}/admin-user/${userId}`, { firstName, lastName, phone, email }, { headers: this.getAuthHeaders() })
  }

  getProfile() {
    return this.http.get<User>(`${this.uri}/profile`, { headers: this.getAuthHeaders() })
  }

  updateProfile(firstName: string, lastName: string, phone: string, email: string) {
    return this.http.put<User>(`${this.uri}/profile`, { firstName, lastName, phone, email }, { headers: this.getAuthHeaders() })
  }

  uploadProfileImage(file: File) {
    const formData = new FormData()
    formData.append('profileImage', file)
    return this.http.post<User>(`${this.uri}/profile-image`, formData, { headers: this.getAuthHeaders() })
  }

  changePassword(currentPassword: string, newPassword: string) {
    return this.http.post<MessageResponse>(`${this.uri}/change-password`, { currentPassword, newPassword }, { headers: this.getAuthHeaders() })
  }

  private getAuthHeaders() {
    const token = localStorage.getItem('token') ?? ''
    return new HttpHeaders({ Authorization: `Bearer ${token}` })
  }
}
